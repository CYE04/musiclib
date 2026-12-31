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

/* ✦ Designed & Built by YuEn © 2025–2026 ✦ */
/* CECP Music Library v3.3 */
(function(){
  // Rollback: set window.CECP_MUSICLIB_CONFIG={canStaff:false} before this script.
  const staffAssetBase=new URL('.',document.currentScript?.src||location.href).href;
  let staffViewPromise;
  function loadStaffView(){
    if(!staffViewPromise) staffViewPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=new URL('staff-view.js?v=20261231-multipage',staffAssetBase).href;
      script.onload=()=>resolve(window.CecpStaffView);
      script.onerror=()=>{script.remove();staffViewPromise=null;reject(new Error('staff-view load failed'));};
      document.head.appendChild(script);
    });
    return staffViewPromise;
  }
  const ML_VER='20261229-choral-scale';   // ← 改 musiclib.css 就要跟 index.html 的 ?v= 一起 bump（宿主没给 #ml-style 时由它注入）
  const GITHUB_API='https://api.github.com/repos/CYE04/songs/contents';
  const RAW_BASE='https://raw.githubusercontent.com/CYE04/songs/main/';
  const HALO_BASE='https://cecp.it';
  function resolveMediaUrl(url){
    if(!url) return '';
    if(/^https?:\/\//i.test(url)) return url;
    if(String(url).startsWith('/')) return HALO_BASE+url;
    return HALO_BASE+'/'+url;
  }
  const LOGO_SRC=(function(){
    try{
      const cur=document.currentScript && document.currentScript.src ? new URL(document.currentScript.src, location.href) : null;
      return cur ? new URL('olive-fellowship-logo.png', cur.href).href : 'olive-fellowship-logo.png';
    }catch(_){
      return 'musiclib/olive-fellowship-logo.png';
    }
  })();
  const TRANSPOSE_LOGO_SRC=(function(){
    try{
      const cur=document.currentScript && document.currentScript.src ? new URL(document.currentScript.src, location.href) : null;
      return cur ? new URL('cecp-olive-logo.svg', cur.href).href : 'cecp-olive-logo.svg';
    }catch(_){
      return 'cecp-olive-logo.svg';
    }
  })();
  const SOUNDTOUCH_PROCESSOR_URL=(function(){
    try{
      const cur=document.currentScript && document.currentScript.src ? new URL(document.currentScript.src, location.href) : null;
      return cur ? new URL('soundtouch-processor.js', cur.href).href : new URL('soundtouch-processor.js', location.href).href;
    }catch(_){
      return 'soundtouch-processor.js';
    }
  })();
  const WECHAT='CYuen_290104';
  const INTERNAL_KEY='cecp2026';
  const THEME_KEY='cecp:musiclib:theme';
  const SONG_STATE_KEY='cecp:musiclib:song-state:v1';
  const SEARCH_HISTORY_KEY='cecp:musiclib:search-history:v1';
  const THEME_MODES=['system','light','dark'];
  const SLOW_BPM_MAX=99;
  const FAST_BPM_MIN=100;
  /* 「类型」这一维现在只管**状态**：收藏 / 本堂唱过 / 最近练过。
     原来混在这里的「快歌 / 慢歌」挪到了独立的「速度」维度 —— 它是曲子的属性，
     跟「我收藏了没」不是一类东西，混在一排里选了一个就选不了另一个。 */
  const QUICK_FILTERS=[
    {id:'全部',label:'全部',match:()=>true},
    {id:'收藏',label:'收藏',match:s=>!!getSongState(s.id).favorite},
    {id:'本堂',label:'本堂唱过',match:s=>!!getSongState(s.id).serviceUsed},
    {id:'练过',label:'最近练过',match:s=>!!getSongState(s.id).openedAt}
  ];
  /* 速度：库里 BPM 是 51–168，实测分布 ≤69 有 29 首、70–99 有 34 首、≥100 有 24 首。
     没按等距切 —— 100~129 这一段实际只有 1 首，切出来就是个永远点不动的空档。 */
  const SPEED_FILTERS=[
    {id:'全部',label:'全部',match:()=>true},
    {id:'慢',label:'慢',hint:'≤69',match:s=>{const b=getSongBpm(s);return Number.isFinite(b)&&b<=69;}},
    {id:'中速',label:'中速',hint:'70–99',match:s=>{const b=getSongBpm(s);return Number.isFinite(b)&&b>=70&&b<=99;}},
    {id:'快',label:'快',hint:'≥100',match:s=>{const b=getSongBpm(s);return Number.isFinite(b)&&b>=100;}}
  ];
  /* 年代：按专辑年份分段。库里跨度 1995–2024，近几年和 2010 年代各占一大块。 */
  const ERA_FILTERS=[
    {id:'全部',label:'全部',match:()=>true},
    {id:'近五年',label:'近五年',hint:'2020–',match:s=>Number(s.albumYear)>=2020},
    {id:'2010年代',label:'2010 年代',hint:'2010–19',match:s=>{const y=Number(s.albumYear);return y>=2010&&y<=2019;}},
    {id:'更早',label:'更早',hint:'–2009',match:s=>{const y=Number(s.albumYear);return y>0&&y<=2009;}}
  ];
  const SOURCE_RULES=[
    {name:'赞美之泉',patterns:['赞美之泉','stream of praise']},
    {name:'约书亚乐团',patterns:['约书亚乐团','joshua band','约书亚']},
    {name:'火把音乐',patterns:['火把音乐','torch music','torch worship']},
    {name:'泥土音乐',patterns:['泥土音乐','soil music']},
    {name:'小羊诗歌',patterns:['小羊诗歌','lamb music']},
    {name:'生命河灵粮堂',patterns:['生命河','river of life']},
    {name:'希尔颂',patterns:['hillsong']},
    {name:'伯特利音乐',patterns:['bethel music','bethel']},
    {name:'高地敬拜',patterns:['elevation worship','elevation']},
    {name:'城市之光',patterns:['cityalight']},
    {name:'激励者乐团',patterns:['planetshakers']},
    {name:'其他',patterns:[]}
  ];

  /* ══ 作者 / 团队头像 ══════════════════════════════════════════════
     首页「按作者 / 团队」那排圆头像的图，放在 resouces 仓库的 artist/ 下：
         https://cecpadua.github.io/resouces/artist/<名字拼音>.jpg

     加新作者：把正方形图片(1:1，200×200 以上)按【作者名的全拼、全小写、
     不加声调不加空格】命名丢进 artist/ 就行，代码不用动 —— 下面
     artistLogoUrl() 会自动按拼音拼出网址（赞美之泉 → zanmeizhiquan.jpg）。

     只有拼音猜不出来的才需要在这张表里写一行，比如英文名的团队：
     KUA Worship 的文件叫 kua.jpg，按拼音会猜成 kuaworship.jpg，所以得手写。

     图 404 也不会出问题：自动退回「该作者第一首有封面的歌」，再退回名字首字。
     ⚠️ 别直接外链官方 logo（防盗链 + 版权），自己存一份进 artist/。 */
  const ARTIST_LOGO_BASE='https://cecpadua.github.io/resouces/artist/';
  const ARTIST_LOGOS={
    'KUA Worship':'kua.jpg'      // 英文名，拼音猜不出来，手写文件名
    // 其余走拼音自动匹配：赞美之泉/约书亚乐团/火把音乐 已在 artist/ 里
  };
  /* 作者名 -> 头像网址。表里手写的优先；否则用 pinyin-pro 转全拼去猜文件名。
     值里带 :// 就当成完整网址直接用，否则当成 artist/ 下的文件名。 */
  function artistLogoUrl(name){
    const key=cleanText(name);
    if(!key) return '';
    const manual=ARTIST_LOGOS[key];
    if(manual) return /:\/\//.test(manual)?manual:ARTIST_LOGO_BASE+manual;
    let slug='';
    try{
      if(window.pinyinPro&&typeof window.pinyinPro.pinyin==='function'){
        slug=window.pinyinPro.pinyin(key,{toneType:'none',type:'array'}).join('');
      }
    }catch(_){}
    slug=String(slug||key).toLowerCase().replace(/[^a-z0-9]/g,'');
    return slug?ARTIST_LOGO_BASE+slug+'.jpg':'';
  }

  if(!document.getElementById('ml-style')){
    const s=document.createElement('link');s.id='ml-style';s.rel='stylesheet';
    try{
      const cur=document.currentScript && document.currentScript.src ? new URL(document.currentScript.src, location.href) : null;
      const cssUrl=cur ? new URL('musiclib.css', cur.href) : new URL('musiclib.css', location.href);
      cssUrl.searchParams.set('v',ML_VER);
      s.href=cssUrl.href;
      s.onerror=()=>{ if(!/cye04\.github\.io\/musiclib\/musiclib\.css/.test(s.href)) s.href='https://cye04.github.io/musiclib/musiclib.css?v='+encodeURIComponent(ML_VER); };
    }catch(_){
      s.href='musiclib.css?v='+encodeURIComponent(ML_VER);
      s.onerror=()=>{ s.href='https://cye04.github.io/musiclib/musiclib.css?v='+encodeURIComponent(ML_VER); };
    }
    document.head.appendChild(s);
  }

  const root=document.getElementById('music-library');
  if(!root)return;
  let _viewportLayout=null;
  document.documentElement.classList.add('ml-fullscreen');
  if(document.body) document.body.classList.add('ml-fullscreen');
  root.setAttribute('data-ml-version',ML_VER);
  try{console.info('[musiclib] loaded version',ML_VER);}catch(_){}

  /* ── 嵌入模式 ?embed=1 ──────────────────────────────────────
     给内通「现场」页当谱面板用：只显示 ?song= 那一首的详情
     （简谱 / 移调 / 原图 / 节拍器都在），曲库外壳全部藏起来；
     大播放器压成一条，点 ♪ 才展开。纯新增，不带 embed 参数时毫无影响。 */
  const ML_EMBED=(function(){
    try{
      const v=new URL(location.href).searchParams.get('embed');
      return v!==null && v!=='0' && v!=='false';
    }catch(_){return false;}
  })();
  if(ML_EMBED){
    root.classList.add('ml-embed');
    const es=document.createElement('style');
    es.id='ml-embed-style';
    /* 注意：musiclib.css 里不少规则用了 #music-library #xxx（两个 ID）+ !important，
       所以这里也必须带 #music-library 前缀，否则特异性不够压不过它。 */
    const E='#music-library.ml-embed';
    const EC=E+':not(.ml-embed-player)';
    es.textContent=[
      /* 只留详情浮层，其余曲库外壳（搜索/列表/首页面板/播放大视图…）全藏 */
      E+'>*{display:none!important}',
      E+'>#ml-detail{display:block!important}',
      /* 灯箱/提示条平时不占位，只有自己打开时才显示 */
      E+'>#ml-lightbox.open{display:block!important}',
      E+'>#ml-toast.show{display:block!important}',
      /* 详情占满、不再是浮层 */
      E+' #ml-detail{position:static!important;inset:auto!important;background:transparent!important}',
      E+' #ml-detail-overlay,'+E+' #ml-detail-swipe-hint{display:none!important}',
      E+' #ml-detail-dialog{position:static!important;width:100%!important;max-width:none!important;',
      '  height:100dvh!important;max-height:100dvh!important;border-radius:0!important;',
      '  transform:none!important;opacity:1!important;box-shadow:none!important}',
      /* 头部：只留歌名（返回/本堂/投影都去掉） */
      E+' #ml-back,'+E+' #ml-detail-service,'+E+' #ml-detail-projection{display:none!important}',
      E+' #ml-detail-header{padding-left:14px!important}',
      /* 大播放器压成一条：封面/歌词/进度/音量先收起，只留播放键 + 标题 + MP3 */
      E+' #ml-miniplayer{padding:6px 10px!important}',
      EC+' #ml-mp-stage{display:none!important;height:0!important;min-height:0!important}',
      EC+' .pl-progress-wrap,'+EC+' .pl-vol-wrap{display:none!important}',
      EC+' #ml-mp-seek-back,'+EC+' #ml-mp-seek-fwd,'+EC+' #ml-mp-prev,',
      EC+' #ml-mp-next,'+EC+' #ml-mp-shuffle,'+EC+' #ml-mp-repeat{display:none!important}',
      E+' .pl-song-row{gap:8px}',
      /* 节拍器：平时收起，点小图标才展开（现场不占地方） */
      /* 嵌入模式里节拍器仍然是「内联展开」，不走弹窗那一套：
         把弹窗壳整个摊平（否则 .ml-met 被包在 [hidden] 的壳里，
         下面两条 display:block!important 救不了父级，节拍器永远出不来）。 */
      E+' .ml-met-pop{position:static!important;display:block!important;width:auto!important;',
      '  max-height:none!important;overflow:visible!important;box-shadow:none!important;',
      '  transform:none!important;animation:none!important;border-radius:0!important;z-index:auto!important}',
      E+' .ml-met-pop-x{display:none!important}',
      E+' .ml-met-pop .ml-met-sub,'+E+' .ml-met-pop .ml-met-hint{display:block!important}',
      E+' .ml-met-pop .ml-met-top{padding-right:0!important}',
      E+':not(.ml-embed-metro) .ml-met{display:none!important}',
      E+'.ml-embed-metro .ml-met{display:block!important}',
      /* 展开/收起播放器的小图标 */
      '.ml-embed-toggle{flex:none;width:30px;height:30px;border-radius:9px;border:none;cursor:pointer;',
      '  display:inline-flex;align-items:center;justify-content:center;font-size:14px;',
      '  background:rgba(127,127,127,.16);color:inherit}',
      '.ml-embed-toggle.on{background:rgba(0,113,227,.18)}',
      /* 谱身占满剩余高度 */
      E+' #ml-detail-body{max-height:none!important}',
    ].join('\n');
    document.head.appendChild(es);
  }
  ensureNoIndexMeta();
  if(!hasInternalKey()){
    renderInternalOnlyNotice();
    return;
  }

  /* 真正在滚的那个元素。
     这里历史上一律写死 root(#music-library)，那是「容器自己滚」的年代留下的。
     现在版式改成整页滚，滚动条在 <html> 上，root.scrollTop 恒为 0 ——
     于是「存位置」存到 0、「还原位置」调了个空 scrollTo、「是否在顶部」永远为真。
     看完一首歌返回列表跳回顶部、下拉刷新在半中间也能触发，都是这一个根因。
     两种版式都判一次，将来版式再改也不用回来动它。 */
  function mlScroller(){
    return (root.scrollHeight>root.clientHeight+1) ? root : (document.scrollingElement||document.documentElement);
  }

  /* albumFilter：点专辑封面后「只看这张专辑」。
     以前点专辑只是把 sourceFilter 设成该专辑的作者（于是看到那位作者全部 51 首），
     再 scrollIntoView 滚到那一组 —— 看着像筛了，其实没筛。
     跟 sourceFilter 一样参与 render() 的筛选链，也一样被那几个「重置」入口清掉。 */
  /* browseMode：诗歌库视图当前在列什么。
     'songs' 是原来的歌曲列表；'albums' / 'artists' 是「全部」点进来的索引页。
     以前货架上那两个「全部」都是 data-nav="library"，点专辑的「全部」跳到的是
     全部诗歌，不是全部专辑 —— 按钮就在「专辑」标题右边，指向却是别处。 */
  let browseMode='songs';
  /* 按调性筛选（多选）。空数组 = 不限。
     敬拜团找歌第一件事就是「这个调我们能不能弹」，而库里 8 个调分布很散
     （G21 / D17 / F17 / C12 / E10 / A8 / Ab1 / Bb1），值得单独一行。
     拍号没做成筛选：87 首里 85 首是 4/4，筛了等于没筛。 */
  let toneFilter=[];
  let speedFilter='全部';
  let eraFilter='全部';
  let songs=[],query='',sourceFilter='全部',intentFilter='全部',albumFilter='全部',_activeDetailSongId='',_activeDetailKey='',_detailReturnScroll=0;
  let searchHistory=loadSearchHistory(),_searchHistoryTimer=null;
  let _filterItemQuery='';
  let _apLoaded=false,_ap=null;
  let _audioCtx=null,_metroTimer=null,_metroNext=0,_metroRunning=false,_metroBpm=72,_metroOwner=null;
  let _toolsController=null,_workspaceController=null;
  let _storyController=null;
  let _themeObserver=null;
  let _detailStatePushed=false,_detailReturnPlayer=false;
  let _revealObserver=null,_weatherCache=null;
  let _pullRefreshing=false;

  // StudioLive-inspired console glyphs: one grid, square joins, 1.5px strokes.
  const CONSOLE_ICONS = {
  "globe": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><ellipse cx=\"12\" cy=\"12\" rx=\"4\" ry=\"9\"/><path d=\"M3 12h18\"/>",
  "home": "<path d=\"M3 10 12 3l9 7M5 9v12h14V9M9 21v-7h6v7\"/>",
  "search": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15 15 6 6\"/>",
  "library": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\"/><path d=\"M7 4v16M11 8h6M11 12h6M11 16h4\"/>",
  "queue": "<path d=\"M3 5h14M3 10h14M3 15h8M16 14v7M12.5 17.5h7\"/>",
  "heart": "<path d=\"m12 20-9-9V6l3-3h3l3 3 3-3h3l3 3v5l-9 9Z\"/>",
  "heartFill": "<path d=\"m12 20-9-9V6l3-3h3l3 3 3-3h3l3 3v5l-9 9Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "check": "<path d=\"m4 12 5 5L20 6\"/>",
  "settings": "<path d=\"M3 6h18M3 12h18M3 18h18\"/><path d=\"M7 3v6M16 9v6M10 15v6\"/>",
  "user": "<circle cx=\"12\" cy=\"7\" r=\"4\"/><path d=\"M4 21v-3l4-4h8l4 4v3\"/>",
  "play": "<path d=\"m7 4 13 8-13 8Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "score": "<path d=\"M3 6h9M3 11h9M3 16h5M16 4v13\"/><path d=\"m16 4 5 2v4l-5-2\"/><circle cx=\"13\" cy=\"18\" r=\"3\" fill=\"currentColor\" stroke=\"none\"/>",
  "close": "<path class=\"ml-motion-line ml-motion-line-a\" d=\"m6 6 12 12\"/><path class=\"ml-motion-line ml-motion-line-b\" d=\"m18 6-12 12\"/>",
  "theme": "<path d=\"M15 3a9 9 0 1 0 6 12A9 9 0 0 1 15 3Z\"/>",
  "more": "<path d=\"M4 11h2v2H4zm7 0h2v2h-2zm7 0h2v2h-2z\" fill=\"currentColor\" stroke=\"none\"/>",
  "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2\"/>",
  "system": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"13\"/><path d=\"M8 21h8M12 17v4\"/>",
  "listMusic": "<path d=\"M3 5h10M3 10h10M3 15h7M17 4v13l4-1V7l-4 1\"/><circle cx=\"14.5\" cy=\"18\" r=\"2.5\" fill=\"currentColor\" stroke=\"none\"/>",
  "rotateCcw": "<path d=\"M3 9h6M3 9V3M3 9a9 9 0 1 1 0 6\"/>",
  "refreshCcw": "<path d=\"M21 3v6h-6M3 21v-6h6M21 9a9 9 0 0 0-16-3M3 15a9 9 0 0 0 16 3\"/>",
  "minus": "<path d=\"M5 12h14\"/>",
  "plus": "<path d=\"M12 5v14M5 12h14\"/>",
  "timerReset": "<path d=\"M9 2h6M12 2v3M12 9v6l4 2\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>",
  "crosshair": "<circle cx=\"12\" cy=\"12\" r=\"5\"/><path d=\"M12 2v6M12 16v6M2 12h6M16 12h6\"/>",
  "flag": "<path d=\"M5 21V3h14l-3 5 3 5H5\"/>",
  "markerA": "<path d=\"m6 19 6-14 6 14M8.5 13h7\"/>",
  "markerB": "<path d=\"M7 5v14h6a3.5 3.5 0 0 0 0-7H7m0-7h6a3.5 3.5 0 0 1 0 7\"/>",
  "jumpToMarker": "<path d=\"M4 12h12m-5-5 5 5-5 5M20 5v14\"/>",
  "playhead": "<path d=\"M12 3v18M3 7l5 5-5 5M21 7l-5 5 5 5\"/>",
  "arrowLeftRight": "<path d=\"m7 3-4 4 4 4M3 7h18m-4 6 4 4-4 4M21 17H3\"/>",
  "skipBack": "<path d=\"M4 5h2v14H4zm15 0L8 12l11 7Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "skipForward": "<path d=\"M18 5h2v14h-2zM5 5l11 7-11 7Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "rewind": "<path d=\"m12 5-10 7 10 7Zm10 0-10 7 10 7Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "pause": "<path d=\"M6 4h4v16H6zm8 0h4v16h-4z\" fill=\"currentColor\" stroke=\"none\"/>",
  "fastForward": "<path d=\"m2 5 10 7-10 7Zm10 0 10 7-10 7Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "circleHelp": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9 9V7h6v4l-3 2v2M12 17v1\"/>",
  "tools": "<path d=\"M14.7 6.3a5 5 0 0 0-6.4 6.4l-5.1 5.1a2.1 2.1 0 0 0 3 3l5.1-5.1a5 5 0 0 0 6.4-6.4l-3 3-3-3 3-3Z\"/>",
  "circlePlay": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m10 7 7 5-7 5Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "projection": "<path d=\"M2 3h20M4 3v12h16V3M12 15v6m-5 1 5-3 5 3\"/><path d=\"m10 6 5 3-5 3Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "filter": "<path d=\"M3 6h18M6 12h12M9 18h6\"/>",
  "expand": "<path d=\"M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6\"/>",
  "shuffle": "<path d=\"M3 5h3l12 14h3M3 19h3L18 5h3M17 2l4 3-4 3M17 16l4 3-4 3\"/>",
  "repeat": "<path d=\"M3 11V5h18m-4-4 4 4-4 4M21 13v6H3m4-4-4 4 4 4\"/>",
  "volume": "<path d=\"M3 9h4l5-5v16l-5-5H3ZM16 8v8M20 5v14\"/>",
  "mic": "<rect x=\"9\" y=\"2\" width=\"6\" height=\"12\"/><path d=\"M5 9v4l4 5h6l4-5V9M12 18v4M8 22h8\"/>",
  "share": "<path d=\"M4 12v9h16v-9M12 16V2m-5 5 5-5 5 5\"/>",
  "download": "<path d=\"M4 15v6h16v-6M12 2v14m-5-5 5 5 5-5\"/>",
  "lrc": "<path d=\"M5 2h10l4 4v16H5ZM15 2v5h4M8 11h8M8 15h8M8 19h5\"/>",
  "keyboard": "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\"/><path d=\"M7 4v16M12 4v16M17 4v16\"/><path d=\"M5 4h3v9H5zm5 0h3v9h-3zm5 0h3v9h-3z\" fill=\"currentColor\" stroke=\"none\"/>",
  "metro": "<path d=\"M8 3h8l5 18H3ZM7 18h10M12 16 17 5M8 8h4M7 12h4\"/>",
  "youtube": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\"/><path d=\"m10 8 6 4-6 4Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "chat": "<path d=\"M3 4h18v12H9l-6 5Z\"/><path d=\"M7 8h10M7 12h7\"/>",
  "camera": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M17 6h1\"/>",
  "mail": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\"/><path d=\"m3 5 9 8 9-8\"/>",
  "grip": "<path d=\"M7 4h2v2H7zm8 0h2v2h-2zM7 11h2v2H7zm8 0h2v2h-2zM7 18h2v2H7zm8 0h2v2h-2z\" fill=\"currentColor\" stroke=\"none\"/>",
  "eraser": "<path d=\"m4 14 9-11 8 7-9 11H8Zm4-5 8 7M12 21h9\"/>"
};
  function uiText(key,fallback,vars){
    const translated=window.CecpMusiclibI18n?.t(key,vars);
    return translated&&translated!==key?translated:String(fallback||key).replace(/\{(\w+)\}/g,(token,name)=>vars&&Object.prototype.hasOwnProperty.call(vars,name)?String(vars[name]):token);
  }
  function icon(name,size=18){
    const arrows={chevronLeft:'m10 4-4 4 4 4',chevronRight:'m6 4 4 4-4 4',chevronDown:'m4 6 4 4 4-4',collapse:'m4 6 4 4 4-4'};
    const motion=name==='close'?' ml-motion-icon ml-motion-icon-close':name==='collapse'?' ml-motion-icon ml-motion-icon-collapse':'';
    const shape=arrows[name]?'<path d="'+arrows[name]+'"/>':CONSOLE_ICONS[name]||CONSOLE_ICONS.more;
    return `<svg class="ml-console-icon${motion}" width="${size}" height="${size}" viewBox="0 0 ${arrows[name]?16:24} ${arrows[name]?16:24}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${shape}</svg>`;
  }

  root.innerHTML=`
    <aside id="ml-sidebar" aria-label="诗歌库导航">
      <div id="ml-sidebar-brand">
        <span class="ml-brand-dot"><img src="${LOGO_SRC}" alt="橄榄树团契"></span>
        <span>
          <strong data-i18n="header.brand">CECP 诗歌库</strong>
          <small data-i18n="header.practice">敬拜练习</small>
        </span>
      </div>
      <nav id="ml-side-nav" aria-label="主要页面">
        <button class="ml-side-link active" type="button" data-nav="home">${icon('home')}<span data-i18n="nav.home">首页</span></button>
        <button class="ml-side-link" type="button" data-nav="search">${icon('search')}<span data-i18n="nav.search">搜索</span></button>
        <button class="ml-side-link" type="button" data-nav="library">${icon('library')}<span data-i18n="nav.library">诗歌库</span></button>
        <button class="ml-side-link" id="ml-side-tools" type="button" data-nav="tools" aria-haspopup="dialog" aria-expanded="false" aria-controls="ml-tools-dialog">${icon('tools')}<span data-i18n="nav.tools">工具箱</span></button>
        <button class="ml-side-link" type="button" data-nav="playlist">${icon('queue')}<span data-i18n="nav.playlist">播放列表</span></button>
        <button class="ml-side-link" type="button" data-nav="favorites">${icon('heart')}<span data-i18n="nav.favorites">收藏</span></button>
        <button class="ml-side-link ml-side-link-proj" id="ml-side-projection" type="button">${icon('projection')}<span data-i18n="nav.projection">投影模式</span></button>
      </nav>
    </aside>
    <div id="ml-header">
      <div id="ml-nav">
        <div id="ml-nav-leading">
        <div id="ml-brand">
          <span class="ml-brand-dot"><img src="${LOGO_SRC}" alt="橄榄树团契"></span>
          <span class="ml-brand-copy">
            <span class="ml-brand-name" data-i18n="header.brand">CECP 诗歌库</span>
            <span class="ml-brand-sub" data-i18n="header.subtitle">敬拜练习 · 歌谱 · 音频</span>
          </span>
        </div>
        </div>
        <div id="ml-search-wrap">
          <span id="ml-search-icon">${icon('search')}</span>
          <input id="ml-search" type="search" data-i18n-placeholder="header.searchPlaceholder" placeholder="搜索歌名、拼音、歌手、歌词、主题..." autocomplete="off" autocorrect="off"/>
          <button id="ml-search-clear" type="button" data-i18n-label="header.clearSearch" aria-label="清空搜索" hidden>${icon('close',16)}</button>
        </div>
        <div id="ml-nav-actions">
          <button class="ml-weather-pill" id="ml-weather-pill" type="button" data-i18n-label="header.weather" aria-label="今日天气">--°C</button>
          <button id="ml-hero-projection" class="ml-nav-icon-btn" type="button" aria-label="进入投影模式" title="进入投影模式">${icon('projection')}</button>
          <button class="ml-nav-icon-btn" id="ml-nav-search" type="button" aria-label="聚焦搜索">${icon('search')}</button>
          <button class="ml-nav-icon-btn" id="ml-nav-language" type="button" aria-haspopup="dialog" aria-controls="ml-dock-dialog" aria-expanded="false" data-i18n-label="nav.language" aria-label="语言">${icon('globe',22)}</button>
          <button class="ml-nav-icon-btn" id="ml-nav-theme" type="button" aria-label="切换深浅主题">${icon('system')}</button>
        </div>
      </div>
      <div class="ml-home-tabs" data-part="home">
        <button type="button" class="is-selected" data-nav="home" data-i18n="common.all">全部</button>
        <button type="button" data-nav="library" data-i18n="nav.library">诗歌库</button>
        <button type="button" data-nav="favorites" data-i18n="nav.favorites">收藏</button>
        <button type="button" id="ml-home-playlists" data-i18n="playlists.mine">我的歌单</button>
      </div>
      <div id="ml-greet-row" data-part="home">
        <h1 id="ml-greet-title">诗歌库</h1>
        <div id="ml-greet-stats">
          <span class="ml-greet-stat"><strong id="ml-hero-song-count">--</strong> <span data-i18n="home.songUnit">首诗歌</span></span>
          <span class="ml-greet-stat"><strong id="ml-hero-fav-count">0</strong> <span data-i18n="home.favoriteUnit">收藏</span></span>
          <span class="ml-greet-stat"><strong id="ml-hero-service-count">0</strong> <span data-i18n="home.serviceUnit">本堂唱过</span></span>
        </div>
      </div>
      <section id="ml-tiles-sec" data-part="home" aria-label="继续上次练习">
        <div class="ml-shelf-head">
          <h2 data-i18n="home.recent">继续练习</h2>
          <button class="ml-shelf-more" type="button" data-nav="library">全部诗歌 ${icon('chevronRight',15)}</button>
        </div>
        <div id="ml-recent-list" class="ml-tile-grid"></div>
      </section>
      <section id="ml-worship-picks" class="ml-reveal" data-part="home" aria-label="每日推荐">
        <div id="ml-wp-glow" aria-hidden="true"></div>
        <div id="ml-wp-bg" aria-hidden="true"></div>
        <div id="ml-wp-shell">
          <div id="ml-wp-hero">
            <div class="ml-wp-eyebrow">今日推荐</div>
            <div id="ml-wp-subtitle" data-i18n="home.recommendedSongs">今天推荐的三首诗歌</div>
            <h2 id="ml-wp-title">正在预备今日敬拜推荐</h2>
            <div id="ml-wp-artist">今日推荐</div>
            <p id="ml-wp-lyric">愿今天的第一首歌，把心安静带到神面前。</p>
            <div id="ml-wp-tags"></div>
            <div id="ml-wp-actions">
              <button id="ml-wp-play" class="ml-wp-action is-primary" type="button" disabled>
                <span class="ml-wp-action-icon">${icon('play',15)}</span>
                <span data-i18n="home.quickPlay">快速播放</span>
              </button>
              <button id="ml-wp-open" class="ml-wp-action" type="button" disabled>
                <span class="ml-wp-action-icon">${icon('score',15)}</span>
                <span data-i18n="home.viewScore">查看歌谱</span>
              </button>
            </div>
          </div>
          <div id="ml-wp-side">
            <div id="ml-wp-greeting">
              <span id="ml-wp-greeting-main">今日平安</span>
              <strong id="ml-wp-greeting-sub">正在读取今日时间</strong>
            </div>
            <div id="ml-wp-list"></div>
          </div>
        </div>
      </section>
      <div id="ml-shelves" data-part="home"></div>
      <div id="ml-search-history" data-part="browse" hidden></div>
      <div id="ml-filter-section" data-part="browse">
        <div id="ml-filter-section-head">
          <h2 data-i18n="home.allSongs">全部歌曲</h2>
          <div id="ml-count-wrap">
            <span class="ml-count-label">总数</span>
            <strong id="ml-count"></strong>
          </div>
        </div>
        <div id="ml-filter-toolbar">
          <button id="ml-filter-open" type="button" aria-haspopup="dialog" aria-expanded="false">
            ${icon('filter',15)}
            <span data-i18n="header.filter">筛选</span><strong id="ml-filter-badge" hidden></strong>
          </button>
          <div id="ml-active-filters" aria-label="已选筛选"></div>
        </div>
        <div id="ml-source-bar-inline" aria-label="按作者筛选"></div>
      </div>
    </div>
    <div id="ml-loading"><div id="ml-spinner"></div>正在载入诗歌…</div>
    <div id="ml-list-stage">
      <div id="ml-list-head">
        <div class="ml-section-label">全部诗歌</div>
        <div id="ml-result-count">全部诗歌</div>
      </div>
      <div id="ml-list"></div>
    </div>
    <div id="ml-empty">
      <div id="ml-empty-icon">🎵</div>
      <div id="ml-empty-msg">找不到「<span id="ml-query-text"></span>」</div>
      <div id="ml-empty-sub">库里暂时还没有这首歌，你可以联系 YuEn 申请添加。</div>
      <button id="ml-contact">💬 复制微信号 YuEn</button>
    </div>
    <div id="ml-detail">
      <div id="ml-detail-overlay"></div>
      <div id="ml-detail-swipe-hint"></div>
      <section id="ml-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="ml-detail-title">
      <div id="ml-detail-header">
        <button id="ml-back" type="button">${icon('chevronLeft')}<span data-i18n="common.back">返回</span></button>
        <div id="ml-detail-title"></div>
        <div id="ml-detail-actions">
          <button id="ml-detail-service" class="ml-detail-action" type="button" aria-label="标记本堂唱过">${icon('check',16)}<span>本堂</span></button>
          <button id="ml-detail-projection" class="ml-detail-action" type="button" aria-label="投影模式">${icon('projection',16)}<span>投影</span></button>
          <button id="ml-detail-save" class="ml-detail-action" type="button" data-i18n-label="playlists.saveSong" aria-label="保存到歌单">${icon('plus',16)}</button>
          <button id="ml-detail-favorite" class="ml-detail-action" type="button" aria-label="收藏诗歌">${icon('heart',16)}</button>
          <button id="ml-detail-share" class="ml-detail-action" type="button" aria-label="分享诗歌">${icon('share',16)}<span>分享</span></button>
        </div>
      </div>
      <div id="ml-miniplayer" role="group" aria-label="练习播放控制">
        <audio id="ml-mp-audio"></audio>
        <div id="ml-mp-stage">
          <div id="ml-mp-cover-wrap">
            <div id="ml-mp-cover"><span>♪</span></div>
          </div>
          <div id="ml-mp-lrc-panel">
            <div id="ml-mp-lrc-inner"></div>
          </div>
        </div>
      <div class="pl-song-row">
        <div class="pl-info">
          <div id="ml-mp-title" class="pl-title"></div>
          <div id="ml-mp-artist" class="pl-artist"></div>
        </div>
        <button class="pl-btn" id="ml-mp-expand" type="button" aria-label="打开播放器与同步歌词" title="打开播放器">${icon('lrc',16)}<span>播放器</span></button>
      </div>
      <div id="ml-mp-live-lyric" class="pl-live-lyric" aria-label="当前歌词">歌词将在播放时显示</div>
      <div class="pl-progress-wrap">
        <div class="pl-progress-bar"><div class="pl-progress-fill" id="ml-mp-fill"></div></div>
        <div class="pl-times"><span id="ml-mp-cur">0:00</span><span id="ml-mp-dur">0:00</span></div>
      </div>
      <div class="pl-controls">
        <button class="pl-btn" id="ml-mp-shuffle" type="button" aria-label="随机播放" aria-pressed="false" title="随机播放">${icon('shuffle',16)}<span class="pl-shuffle-label">随机</span></button>
        <button class="pl-btn" id="ml-mp-seek-back" aria-label="后退15秒">${icon('rewind',17)}</button>
        <button class="pl-btn" id="ml-mp-prev" data-i18n-label="player.previous" aria-label="上一首">${icon('skipBack',16)}</button>
        <button class="pl-btn pl-playpause" id="ml-mp-playpause" aria-label="播放">${icon('play',18)}</button>
        <button class="pl-btn" id="ml-mp-next" data-i18n-label="player.next" aria-label="下一首">${icon('skipForward',16)}</button>
        <button class="pl-btn" id="ml-mp-seek-fwd" aria-label="前进15秒">${icon('fastForward',17)}</button>
        <button class="pl-btn pl-repeat" id="ml-mp-repeat" aria-label="循环">${icon('repeat',16)}</button>
        <button class="ml-audio-tool" id="ml-mp-pitch-open" type="button" aria-label="打开音频变调与变速面板">${icon('settings',15)}<span class="ml-audio-tool-k">音频</span><span class="ml-audio-tool-v">变调</span><span class="ml-audio-tool-mode">OFF</span></button>
      </div>
      <div class="pl-vol-wrap">
        ${icon('volume',13)}
        <input class="pl-vol" id="ml-mp-vol" type="range" min="0" max="1" step="0.02" value="1">
        ${icon('volume',13)}
      </div>
    </div>

      <div id="ml-detail-body"></div>
      </section>
    </div>
    <div id="ml-player-view">
      <!-- 模糊封面背景板：必须挂在 #ml-player-view（fixed，不滚）上。
           之前放在 #ml-player-lyrics 里 —— 那是个 overflow:auto 的滚动容器，
           绝对定位的子元素会跟着内容一起滚，滚到哪儿就在哪儿留一条硬边。 -->
      <div id="ml-player-lyrics-bg" aria-hidden="true"></div>
      <div id="ml-player-view-top">
        <button id="ml-player-view-close" class="ml-motion-close-btn" type="button" aria-label="收起播放器">${icon('collapse',20)}</button>
        <div id="ml-player-view-now">
          <div id="ml-player-now-title">正在播放</div>
          <div id="ml-player-now-sub"></div>
        </div>
        <div class="ml-pv-actions">
          <button id="ml-player-view-score" type="button" aria-label="打开这首歌的谱面练习" title="练习 · 谱面 / 移调 / 节拍器">${icon('score',18)}<span>练习</span></button>
          <button id="ml-player-view-menu" type="button" aria-label="切换到队列" title="队列"><span class="ml-pv-ico"></span><span class="ml-pv-label"></span></button>
        </div>
      </div>
      <div id="ml-player-view-grid">
        <aside id="ml-player-rail" aria-hidden="true">
          <button class="ml-player-rail-btn active" type="button" aria-label="歌词">${icon('lrc',16)}</button>
          <button class="ml-player-rail-btn" type="button" aria-label="队列面板">${icon('queue',16)}</button>
          <div class="ml-player-rail-dot"></div>
          <div class="ml-player-rail-dot"></div>
          <div class="ml-player-rail-dot"></div>
        </aside>
        <section id="ml-player-lyrics">
          <div id="ml-player-lyrics-inner"></div>
        </section>
        <aside id="ml-player-side">
          <div id="ml-player-side-tabs">
            <button class="ml-player-side-tab active" id="ml-player-tab-song" type="button">歌曲</button>
            <button class="ml-player-side-tab" id="ml-player-tab-queue" type="button">队列</button>
          </div>
          <div id="ml-player-side-song">
            <div id="ml-player-cover"><span>♪</span></div>
            <div id="ml-player-title"></div>
            <div id="ml-player-artist"></div>
            <div id="ml-player-actions">
              <button class="ml-player-icon-btn" type="button" aria-label="收藏">${icon('heart',16)}</button>
              <button id="ml-player-share" class="ml-player-icon-btn" type="button" aria-label="分享">${icon('share',16)}</button>
            </div>
            <div id="ml-player-pills">
              <span id="ml-player-key" class="ml-player-pill"></span>
              <span id="ml-player-bpm" class="ml-player-pill"></span>
            </div>
          </div>
          <div id="ml-player-side-queue" hidden>
            <div id="ml-player-queue-empty" data-i18n="queue.empty">当前还没有可播放队列</div>
            <div id="ml-player-queue-list"></div>
          </div>
        </aside>
      </div>
      <div id="ml-player-dock">
        <div id="ml-player-dock-song">
          <div id="ml-player-dock-cover"><span>♪</span></div>
          <div id="ml-player-dock-meta">
            <div id="ml-player-dock-title"></div>
            <div id="ml-player-dock-artist"></div>
          </div>
        </div>
        <div id="ml-player-dock-center">
          <div id="ml-player-controls">
            <button class="ml-player-ctl is-ghost" id="ml-player-shuffle" type="button" aria-label="随机播放">${icon('shuffle',16)}</button>
            <button class="ml-player-ctl" id="ml-player-prev" type="button" data-i18n-label="player.previous" aria-label="上一首">${icon('skipBack',18)}</button>
            <button class="ml-player-ctl is-main" id="ml-player-playpause" type="button" aria-label="播放">${icon('play',18)}</button>
            <button class="ml-player-ctl" id="ml-player-next" type="button" data-i18n-label="player.next" aria-label="下一首">${icon('skipForward',18)}</button>
            <button class="ml-player-ctl is-ghost" id="ml-player-repeat-toggle" type="button" aria-label="循环">${icon('repeat',16)}</button>
          </div>
          <div class="ml-player-progress-wrap">
            <span id="ml-player-cur">0:00</span>
            <div class="ml-player-progress-bar" id="ml-player-progress"><div class="ml-player-progress-fill" id="ml-player-fill"></div></div>
            <span id="ml-player-dur">0:00</span>
          </div>
        </div>
        <div id="ml-player-dock-right">
          <button class="ml-audio-tool ml-audio-tool-dock" id="ml-player-pitch-open" type="button" aria-label="打开音频变调与变速面板">${icon('settings',15)}<span class="ml-audio-tool-k">音频</span><span class="ml-audio-tool-v">变调</span><span class="ml-audio-tool-mode">OFF</span></button>
          <span class="ml-player-vol-icon" aria-hidden="true">${icon('volume',14)}</span>
          <input id="ml-player-dock-vol" type="range" min="0" max="1" step="0.02" value="1">
        </div>
      </div>
    </div>
    <div id="ml-audio-panel-backdrop" hidden></div>
    <section id="ml-audio-panel" hidden aria-label="音频变调与变速面板">
      <div id="ml-audio-panel-head">
        <button class="ml-audio-panel-head-btn ml-ap-icon-btn ml-ap-motion-list" id="ml-audio-panel-menu" type="button" aria-label="播放列表">${icon('listMusic',21)}</button>
        <div class="ml-audio-panel-icons" aria-hidden="true">✧✦</div>
        <div id="ml-audio-panel-title">
          <span class="ml-audio-panel-brandmark"><img src="${TRANSPOSE_LOGO_SRC}" alt=""></span>
          <span class="ml-audio-panel-heading"><strong>音频变调</strong><small>CECP Transpose</small></span>
        </div>
        <button class="ml-audio-panel-head-btn ml-motion-close-btn" id="ml-audio-panel-close" type="button" aria-label="关闭 CECP Transpose">${icon('close',22)}</button>
      </div>
      <button id="ml-audio-panel-play" type="button" hidden>
        <span>开始播放</span>
        <span id="ml-audio-panel-play-icon">${icon('circlePlay',21)}</span>
      </button>
      <div id="ml-audio-panel-scrub">
        <div class="ml-audio-panel-scrub-head">
          <strong id="ml-audio-panel-song-title">未加载音频</strong>
          <span id="ml-audio-panel-scrub-time">0:00 / 0:00</span>
        </div>
        <div class="ml-audio-panel-seek-wrap">
          <div id="ml-audio-panel-ab-range" hidden></div>
          <input id="ml-audio-panel-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="音频播放进度">
        </div>
      </div>
      <div class="ml-audio-panel-row" data-control="transpose">
        <div class="ml-audio-panel-rowtop">
          <span>半音变调</span>
          <strong id="ml-audio-transpose-value">0</strong>
          <div class="ml-audio-row-actions">
            <button id="ml-audio-transpose-sync" class="ml-audio-sync-btn" type="button" hidden title="同步当前歌谱调性">同步谱调</button>
            <button id="ml-audio-transpose-reset" class="ml-ap-icon-btn ml-ap-motion-reset" type="button" aria-label="重置半音">${icon('rotateCcw',20)}</button>
          </div>
        </div>
        <div class="ml-audio-panel-control">
          <button id="ml-audio-transpose-down" class="ml-ap-icon-btn ml-ap-motion-minus" type="button" aria-label="降半音">${icon('minus',22)}</button>
          <input id="ml-audio-transpose-range" type="range" min="-12" max="12" step="1" value="0">
          <button id="ml-audio-transpose-up" class="ml-ap-icon-btn ml-ap-motion-plus" type="button" aria-label="升半音">${icon('plus',22)}</button>
        </div>
        <div class="ml-audio-key-bar">
          <label class="ml-audio-key-label" for="ml-audio-base-key">音频原调</label>
          <select id="ml-audio-base-key" class="ml-audio-key-select" aria-label="音频原调">
            <option value="">未标注</option>
            <optgroup label="大调">
              <option value="C">C</option><option value="Db">Db</option><option value="D">D</option><option value="Eb">Eb</option><option value="E">E</option><option value="F">F</option><option value="F#">F#</option><option value="G">G</option><option value="Ab">Ab</option><option value="A">A</option><option value="Bb">Bb</option><option value="B">B</option>
            </optgroup>
            <optgroup label="小调">
              <option value="Am">Am</option><option value="Bbm">Bbm</option><option value="Bm">Bm</option><option value="Cm">Cm</option><option value="C#m">C#m</option><option value="Dm">Dm</option><option value="Ebm">Ebm</option><option value="Em">Em</option><option value="Fm">Fm</option><option value="F#m">F#m</option><option value="Gm">Gm</option><option value="G#m">G#m</option>
            </optgroup>
          </select>
          <button id="ml-audio-detect-key" class="ml-audio-detect-btn" type="button" title="自动分析当前音频调性">测调</button>
        </div>
      </div>
      <div class="ml-audio-panel-row" data-control="pitch">
        <div class="ml-audio-panel-rowtop">
          <span>音高微调</span>
          <strong id="ml-audio-pitch-value">0</strong>
          <button id="ml-audio-pitch-reset" class="ml-ap-icon-btn ml-ap-motion-reset" type="button" aria-label="重置音高细调">${icon('rotateCcw',20)}</button>
        </div>
        <div class="ml-audio-panel-control">
          <button id="ml-audio-pitch-down" class="ml-ap-icon-btn ml-ap-motion-minus" type="button" aria-label="音高降低">${icon('minus',22)}</button>
          <input id="ml-audio-pitch-range" type="range" min="-100" max="100" step="1" value="0">
          <button id="ml-audio-pitch-up" class="ml-ap-icon-btn ml-ap-motion-plus" type="button" aria-label="音高升高">${icon('plus',22)}</button>
        </div>
      </div>
      <div class="ml-audio-panel-row" data-control="speed">
        <div class="ml-audio-panel-rowtop">
          <span>速度 <strong id="ml-audio-speed-value">100%</strong></span>
          <span>节拍 <strong id="ml-audio-tempo-value">bpm</strong></span>
          <button id="ml-audio-speed-reset" class="ml-ap-icon-btn ml-ap-motion-reset" type="button" aria-label="重置速度">${icon('rotateCcw',20)}</button>
        </div>
        <div class="ml-audio-panel-control">
          <button id="ml-audio-speed-down" class="ml-ap-icon-btn ml-ap-motion-minus" type="button" aria-label="降低速度">${icon('minus',22)}</button>
          <input id="ml-audio-speed-range" type="range" min="50" max="150" step="5" value="100">
          <button id="ml-audio-speed-up" class="ml-ap-icon-btn ml-ap-motion-plus" type="button" aria-label="提高速度">${icon('plus',22)}</button>
        </div>
        <div class="ml-audio-speed-presets" aria-label="常用速度">
          <button type="button" data-speed="0.75">75%</button>
          <button type="button" data-speed="0.85">85%</button>
          <button type="button" data-speed="1">100%</button>
          <button type="button" data-speed="1.15">115%</button>
          <button type="button" data-speed="1.25">125%</button>
        </div>
      </div>
      <div class="ml-audio-panel-row" data-control="loop">
        <div class="ml-audio-panel-rowtop">
          <span>A/B 循环</span>
          <div class="ml-audio-loop-actions">
            <button id="ml-audio-loop-toggle" class="ml-audio-loop-switch" type="button" aria-label="开启 A/B 循环" aria-pressed="false">
              <span class="ml-audio-loop-switch-text">OFF</span>
              <span class="ml-audio-loop-switch-knob" aria-hidden="true"></span>
            </button>
            <button id="ml-audio-loop-use-current" class="ml-ap-icon-btn ml-ap-motion-target ml-loop-action-btn" type="button" aria-label="用当前位置补齐 A/B">
              ${icon('playhead',19)}<span class="ml-loop-action-label">当前</span>
            </button>
            <button id="ml-audio-loop-swap" class="ml-ap-icon-btn ml-ap-motion-swap ml-loop-action-btn" type="button" aria-label="交换 A/B 点">
              ${icon('arrowLeftRight',19)}<span class="ml-loop-action-label">交换</span>
            </button>
            <button id="ml-audio-loop-reset" class="ml-ap-icon-btn ml-ap-motion-reset ml-loop-action-btn" type="button" aria-label="清空 A/B 循环点">
              ${icon('close',19)}<span class="ml-loop-action-label">清空</span>
            </button>
            <button id="ml-audio-reset-all" class="ml-ap-icon-btn ml-ap-motion-reset ml-loop-action-btn" type="button" aria-label="重置全部变调、速度与循环设置">
              ${icon('rotateCcw',19)}<span class="ml-loop-action-label">全部重置</span>
            </button>
          </div>
        </div>
        <div id="ml-audio-loop-grid">
          <div class="ml-audio-loop-point" data-point="a">
            <button id="ml-audio-loop-a" class="ml-audio-loop-mark ml-ap-icon-btn ml-ap-motion-mark" type="button" aria-label="设置 A 点">${icon('markerA',18)}</button>
            <input id="ml-audio-loop-a-time" class="ml-audio-loop-time" type="text" inputmode="decimal" value="00:00.0" aria-label="A 点时间">
            <button id="ml-audio-loop-a-jump" class="ml-audio-loop-jump ml-ap-icon-btn ml-ap-motion-right" type="button" aria-label="跳到 A 点">${icon('jumpToMarker',18)}</button>
            <input id="ml-audio-loop-a-label" class="ml-audio-loop-label" type="text" value="marker 1" aria-label="A 点标记名称">
          </div>
          <div class="ml-audio-loop-point" data-point="b">
            <button id="ml-audio-loop-b" class="ml-audio-loop-mark ml-ap-icon-btn ml-ap-motion-mark" type="button" aria-label="设置 B 点">${icon('markerB',18)}</button>
            <input id="ml-audio-loop-b-time" class="ml-audio-loop-time" type="text" inputmode="decimal" value="00:30.0" aria-label="B 点时间">
            <button id="ml-audio-loop-b-jump" class="ml-audio-loop-jump ml-ap-icon-btn ml-ap-motion-right" type="button" aria-label="跳到 B 点">${icon('jumpToMarker',18)}</button>
            <input id="ml-audio-loop-b-label" class="ml-audio-loop-label" type="text" value="marker 2" aria-label="B 点标记名称">
          </div>
        </div>
        <div id="ml-audio-loop-message" role="status" aria-live="polite"></div>
      </div>
      <div id="ml-audio-panel-foot">
        <button id="ml-audio-panel-prev" class="ml-ap-icon-btn ml-ap-motion-left" type="button" data-i18n-label="player.previous" aria-label="上一首">${icon('skipBack',21)}</button>
        <button id="ml-audio-panel-back" class="ml-ap-icon-btn ml-ap-motion-left" type="button" aria-label="后退">${icon('rewind',21)}</button>
        <button id="ml-audio-panel-main" class="ml-ap-icon-btn ml-ap-motion-main" type="button" aria-label="播放或暂停">${icon('play',21)}</button>
        <button id="ml-audio-panel-forward" class="ml-ap-icon-btn ml-ap-motion-right" type="button" aria-label="前进">${icon('fastForward',21)}</button>
        <button id="ml-audio-panel-next" class="ml-ap-icon-btn ml-ap-motion-right" type="button" data-i18n-label="player.next" aria-label="下一首">${icon('skipForward',21)}</button>
        <button id="ml-audio-panel-help" class="ml-ap-icon-btn ml-ap-motion-help" type="button" aria-label="保存播放诊断报告" title="保存播放诊断报告">${icon('circleHelp',21)}</button>
      </div>
      <div id="ml-audio-panel-time">00:00 / 00:00</div>
      <div id="ml-audio-panel-status">未加载音频</div>
    </section>
    <div id="ml-bottom-chrome">
    <div id="ml-nowbar" aria-label="正在播放">
      <div id="ml-nowbar-bg" aria-hidden="true"></div>
      <div class="ml-nowbar-track">
      <div id="ml-nowbar-cover" title="打开播放页"><span>♪</span></div>
      <div id="ml-nowbar-main" title="打开播放页">
        <div id="ml-nowbar-title">正在播放</div>
        <div id="ml-nowbar-artist"></div>
        <div id="ml-nowbar-progress"><div id="ml-nowbar-fill"></div></div>
      </div>
      </div>
      <div id="ml-nowbar-lyric" aria-label="当前歌词">歌词将在播放时显示</div>
      <div class="ml-nowbar-actions">
      <div id="ml-nowbar-controls">
        <button class="ml-nowbar-btn" id="ml-nowbar-shuffle" type="button" aria-label="随机播放">
          ${icon('shuffle',17)}
        </button>
        <button class="ml-nowbar-btn" id="ml-nowbar-prev" type="button" data-i18n-label="player.previous" aria-label="上一首">
          ${icon('skipBack',18)}
        </button>
        <button class="ml-nowbar-btn is-main" id="ml-nowbar-playpause" type="button" aria-label="播放或暂停">
          ${icon('play',18)}
        </button>
        <button class="ml-nowbar-btn" id="ml-nowbar-next" type="button" data-i18n-label="player.next" aria-label="下一首">
          ${icon('skipForward',18)}
        </button>
        <button class="ml-nowbar-btn" id="ml-nowbar-repeat" type="button" aria-label="单曲循环">
          ${icon('repeat',17)}
        </button>
        <div id="ml-nowbar-times"><span id="ml-nowbar-cur">0:00</span><span id="ml-nowbar-dur">0:00</span></div>
      </div>
      <div id="ml-nowbar-extra">
        <button class="ml-nowbar-btn" id="ml-nowbar-expand" type="button" aria-label="打开歌词" title="歌词">
          ${icon('lrc',17)}
        </button>
        <button class="ml-nowbar-btn" id="ml-nowbar-sidebar" type="button" data-i18n-label="desktop.nowPlaying" aria-label="正在播放侧栏">${icon('listMusic',17)}</button>
        <button class="ml-nowbar-btn" id="ml-nowbar-queue" type="button" data-i18n-label="player.queue" aria-label="播放队列" title="播放队列">
          ${icon('queue',17)}
        </button>
      </div>
    </div>
      </div>
    <nav id="ml-bottom-nav" aria-label="手机和平板导航" data-i18n-label="nav.label">
      <div class="ml-dock-pages">
        <button class="ml-bottom-link active" type="button" data-nav="home">${icon('home',24)}<span data-i18n="nav.home">首页</span></button>
        <button class="ml-bottom-link" type="button" data-nav="search">${icon('search',24)}<span data-i18n="nav.search">搜索</span></button>
        <button class="ml-bottom-link" type="button" data-nav="personal">${icon('library',24)}<span data-i18n="nav.yourLibrary">我的歌库</span></button>
        <button class="ml-bottom-link" id="ml-nav-more" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="ml-dock-dialog" data-i18n-label="nav.more" aria-label="更多">${icon('more',24)}<span data-i18n="nav.more">更多</span></button>
      </div>
    </nav>
    </div>
    <div id="ml-dock-sheet" hidden>
      <button id="ml-dock-backdrop" type="button" tabindex="-1" data-i18n-label="common.close" aria-label="关闭"></button>
      <section id="ml-dock-dialog" role="dialog" aria-modal="true" aria-labelledby="ml-dock-title" tabindex="-1">
        <header><h2 id="ml-dock-title" data-i18n="menu.title">更多</h2><button id="ml-dock-close" type="button" data-i18n-label="common.close" aria-label="关闭">${icon('close')}</button></header>
        <div id="ml-dock-links">
          <button class="ml-dock-action" type="button" data-nav="library">${icon('library')}<span data-i18n="nav.library">诗歌库</span>${icon('chevronRight',14)}</button>
          <button class="ml-dock-action" id="ml-dock-theme" type="button" data-i18n-label="theme.switch" aria-label="切换主题">${icon('system')}<span>跟随系统</span>${icon('chevronRight',14)}</button>
          <button class="ml-dock-action" id="ml-dock-language" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="ml-dock-dialog" data-i18n-label="nav.language" aria-label="语言">${icon('globe',22)}<span data-i18n="nav.language">语言</span><small class="ml-language-code">cn</small></button>
          <button class="ml-dock-action" type="button" data-nav="playlist">${icon('queue')}<span data-i18n="nav.playlist">播放列表</span>${icon('chevronRight',14)}</button>
          <button class="ml-dock-action" type="button" data-nav="favorites">${icon('heart')}<span data-i18n="nav.favorites">收藏</span>${icon('chevronRight',14)}</button>
          <button class="ml-dock-action" id="ml-nav-tools" type="button" data-nav="tools" aria-haspopup="dialog" aria-expanded="false" aria-controls="ml-tools-dialog">${icon('tools')}<span data-i18n="nav.tools">工具箱</span>${icon('chevronRight',14)}</button>
          <button class="ml-dock-action" type="button" id="ml-dock-projection">${icon('projection')}<span data-i18n="nav.projection">投影模式</span>${icon('chevronRight',14)}</button>
        </div>
        <div id="ml-dock-languages" hidden>
          <button type="button" class="ml-dock-action" data-language="zh" lang="zh-CN"><span>中文</span><small>Chinese</small><span class="ml-language-check">${icon('check')}</span></button>
          <button type="button" class="ml-dock-action" data-language="it" lang="it"><span>Italiano</span><small>意大利文</small><span class="ml-language-check">${icon('check')}</span></button>
          <button type="button" class="ml-dock-action" data-language="en" lang="en"><span>English</span><small>英文</small><span class="ml-language-check">${icon('check')}</span></button>
        </div>
      </section>
    </div>
    <div id="ml-filter-drawer" hidden>
      <button id="ml-filter-backdrop" type="button" aria-label="关闭筛选"></button>
      <section id="ml-filter-panel" role="dialog" aria-label="筛选诗歌">
        <div id="ml-filter-panel-head">
          <div>
            <div class="ml-section-label">筛选</div>
            <h2>找诗歌</h2>
          </div>
          <div id="ml-filter-panel-actions">
            <button id="ml-filter-reset" type="button">全部清除</button>
            <button id="ml-filter-close" class="ml-motion-close-btn" type="button" aria-label="关闭筛选">${icon('close',18)}</button>
          </div>
        </div>
        <div class="ml-filter-search-wrap">
          <input id="ml-filter-search" type="search" aria-label="搜索筛选项" placeholder="搜索作者、专辑、调性…" autocomplete="off">
          <button id="ml-filter-search-clear" type="button" aria-label="清空筛选项搜索" hidden>清空</button>
        </div>
        <div id="ml-filter-search-empty" role="status" hidden>没有匹配的筛选项，试试其他关键词。</div>
        <div id="ml-filter-panel-body"></div>
        <div id="ml-filter-panel-foot">
          <button id="ml-filter-done" type="button"><span id="ml-filter-done-count">显示全部</span></button>
        </div>
      </section>
    </div>
    <div id="ml-playlist-drawer" hidden>
      <button id="ml-playlist-backdrop" type="button" aria-label="关闭播放列表"></button>
      <section id="ml-playlist-panel" aria-label="播放列表">
        <div id="ml-playlist-head">
          <div>
            <div class="ml-section-label">播放列表</div>
            <h2>当前队列</h2>
          </div>
          <div id="ml-playlist-actions">
            <button id="ml-playlist-clear" type="button">清空</button>
            <button id="ml-playlist-close" class="ml-motion-close-btn" type="button" aria-label="关闭播放列表">${icon('close',18)}</button>
          </div>
        </div>
        <button id="ml-playlist-shuffle" type="button">${icon('shuffle',18)}<span>随机播放全部</span></button>
        <div id="ml-playlist-now"></div>
        <div id="ml-playlist-empty">还没有选择播放列表。点击“随机播放全部”，即可播放曲库中所有有音频的诗歌。</div>
        <div id="ml-playlist-list"></div>
      </section>
    </div>
    <div id="ml-lightbox">
      <button id="ml-lightbox-close" class="ml-motion-close-btn" type="button" aria-label="关闭图片预览">${icon('close',22)}</button>
      <button id="ml-lightbox-prev" class="ml-lightbox-nav" type="button" aria-label="上一张">‹</button>
      <img id="ml-lightbox-img" src="" alt="">
      <button id="ml-lightbox-next" class="ml-lightbox-nav" type="button" aria-label="下一张">›</button>
      <div id="ml-lightbox-toolbar">
        <span id="ml-lightbox-count">1 / 1</span>
        <button id="ml-lightbox-reset" type="button">原始大小</button>
        <a id="ml-lightbox-open" href="#" target="_blank" rel="noopener">打开原图</a>
      </div>
    </div>
  `;

  const $=id=>document.getElementById(id);
  const detail=$('ml-detail');

  (function buildNoticeUI(){
    const noticeHTML=`
      <div class="ml-notice-track">
        <div class="ml-notice-item">
          <span class="ml-notice-dot"></span>
          <span class="ml-notice-text">诗歌版权归原权利人所有，本站仅供学习、练习与敬拜辅助</span>
          <span class="ml-notice-more">版权说明与申请新歌 ${icon('chevronRight',14)}</span>
        </div>
      </div>`;

    const listNotice=document.createElement('button');
    listNotice.id='ml-notice';
    listNotice.type='button';
    // 只跟着搜索框走：贴在搜索框正下方，首页(货架视图)不出现。
    // 歌曲详情里另有一条 #ml-detail-notice，版权说明仍然到得了。
    listNotice.dataset.part='browse';
    listNotice.setAttribute('aria-label','版权与申请新歌说明');
    listNotice.innerHTML=noticeHTML;
    // Keep the copyright notice inside the main header area, directly
    // below the complete search section (including optional search history).
    // This preserves the fixed sidebar and prevents the notice from becoming
    // a separate top-level grid row above the page content.
    const noticeAnchor=$('ml-search-history') || $('ml-search-row');
    if(noticeAnchor) noticeAnchor.insertAdjacentElement('afterend',listNotice);
    else ($('ml-header') || root).appendChild(listNotice);

    const detailNotice=document.createElement('button');
    detailNotice.id='ml-detail-notice';
    detailNotice.type='button';
    detailNotice.setAttribute('aria-label','版权与申请新歌说明');
    detailNotice.innerHTML=noticeHTML;
    ($('ml-detail-body')||detail).insertAdjacentElement('afterend',detailNotice);

    const modal=document.createElement('div');
    modal.id='ml-notice-modal';
    modal.innerHTML=`
      <div id="ml-notice-dialog" role="dialog" aria-modal="true" aria-labelledby="ml-notice-modal-title">
        <button id="ml-notice-close" class="ml-motion-close-btn" type="button" aria-label="关闭">${icon('close',20)}</button>
        <div id="ml-notice-kicker">版权声明</div>
        <h2 id="ml-notice-modal-title">诗歌版权与申请新歌</h2>
        <div id="ml-notice-copy">本站所展示之诗歌、歌词、曲谱、音频及相关资料，其著作权及相关权利均归原权利人所有。本站内容仅用于教会内部诗歌练习、学习与敬拜辅助，不以营利为目的。若相关权利人认为本站任何内容涉及侵权，请与我们联系，我们将在核实后及时处理、修改或下架相关内容。</div>
        <div id="ml-notice-sub">需要申请新歌练习可联系 <strong>YuEn</strong>。制作一首歌通常需要约 <strong>1–2 小时</strong>，请尽量提前说明。</div>
        <div id="ml-notice-actions">
          <button class="ml-notice-action is-copy" id="ml-copy-wechat" type="button">
            ${icon('chat',17)}
            <span class="ml-notice-action-title">复制微信号 YuEn</span>
          </button>
          <button class="ml-notice-action" id="ml-open-ins" type="button">
            ${icon('camera',17)}
            <span class="ml-notice-action-title">打开 YuEn 的 Instagram</span>
          </button>
          <button class="ml-notice-action" id="ml-open-church-ins" type="button">
            ${icon('camera',17)}
            <span class="ml-notice-action-title">教会青年 Instagram</span>
          </button>
        </div>
      </div>`;
    root.appendChild(modal);

    const toast=document.createElement('div');
    toast.id='ml-toast';
    root.appendChild(toast);

    const refresher=document.createElement('div');
    refresher.id='ml-pull-refresh';
    refresher.setAttribute('aria-live','polite');
    refresher.innerHTML='<span class="ml-pull-spinner"></span><span id="ml-pull-refresh-text">下拉刷新</span>';
    root.appendChild(refresher);

    const mbLyric=$('ml-mb-lyric');
    if(mbLyric) mbLyric.textContent='';
  })();

  initMusicTheme();
  syncHaloTheme();
  observeThemeChanges();
  renderSearchHistory();
  renderQuickFilters();

  root.dataset.view='home';
  (function bindTopbarScroll(){
    // 顶栏必须挪出 #ml-header：那块是 position:relative + z-index:1 的层叠上下文，
    // 关在里面的话顶栏的 z-index 再高也只在这块内部有效，会被同级的 #ml-list-stage 盖住。
    const navEl=$('ml-nav');
    if(navEl && navEl.parentElement!==root) root.insertBefore(navEl,root.firstChild);

    // 用 mlScroller() 拿真正在滚的那个元素：版式变过，现在滚的是 <html> 不是这个容器
    let ticking=false;
    const sync=()=>{
      const y=mlScroller().scrollTop||0;
      root.dataset.scrolled=y>4?'1':'0';
      ticking=false;
    };
    const onScroll=()=>{
      if(ticking) return;
      ticking=true;
      requestAnimationFrame(sync);
    };
    root.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('scroll',onScroll,{passive:true});
    sync();

    _viewportLayout=initViewportLayout();
  })();

  let _searchDebounce=0,_lastRenderedQuery=null;
  $('ml-search').addEventListener('input',e=>{
    query=e.target.value.trim();
    if(query){setView('library');syncNavActive('search');}
    updateSearchControls();
    scheduleRememberSearch(query);
    clearTimeout(_searchDebounce);
    _searchDebounce=setTimeout(()=>{
      if(query===_lastRenderedQuery) return;
      _lastRenderedQuery=query;
      render();
    },120);
  });
  $('ml-search').addEventListener('focus',ensurePinyinPro);
  $('ml-search').addEventListener('input',()=>{ ensurePinyinPro(); if(browseMode!=='songs') browseMode='songs'; });
  $('ml-search').addEventListener('keydown',e=>{
    if(e.key==='Enter') rememberSearchTerm(query);
  });
  $('ml-search-submit')?.addEventListener('click',()=>{
    rememberSearchTerm(query);
    render();
  });
  $('ml-search-clear')?.addEventListener('click',()=>{
    query='';
    clearTimeout(_searchDebounce);
    _lastRenderedQuery='';
    const input=$('ml-search');
    if(input){ input.value=''; input.focus(); }
    updateSearchControls();
    render();
  });
  $('ml-back').addEventListener('click',()=>closeDetail());
  $('ml-detail-overlay')?.addEventListener('click',()=>closeDetail());
  /* ═══════════ ESC 层级 ═══════════
     以前这里是一张手写的 if 链，谁不在链上谁就被跳过：开着移调面板按 ESC，
     面板没关、整首歌反而被关掉了（因为掉到最后那条兜底 closeDetail）。
     每加一个新面板都得回来补一条，补漏了就复现同样的毛病。

     改成一张按「从最上层到最下层」排的表，一次只关最上面那层。
     跑在**捕获阶段**：musiclib 里 document 上一共挂了 6 个 keydown 监听器
     (投影/放大器/和弦图/播放器/输入框…)，它们全在冒泡阶段，
     捕获阶段先跑一步就能在它们之前拿到 ESC 并决定归谁管。

     YIELD 是「不归我管」的清单——共享块(和弦指法图、谱面放大器、投影编排台)
     自己带 ESC 处理，而且那几个块要跟别的宿主保持逐字节一致，不能改。
     所以它们开着的时候本处理器直接放行，让事件照常冒泡给它们，行为与改动前完全一致。 */
  const ESC_YIELD = [
    'chord-explorer.open',    // 和弦指法图（共享块自带 ESC）
    '#cecp-scorezoom.open',   // CECP-SCORE-ZOOM 谱面放大器（共享块自带 ESC）
    '.ml-ps-overlay.open',    // 投影编排台（projStudioKeydown 自带 ESC）
  ];

  /* 从上到下。嵌套的层要排在容器层前面（音频面板在播放器里、移调面板在详情里）。 */
  const ESC_LAYERS = [
    { name:'我的歌单弹窗', open:()=>_workspaceController?.isDialogOpen(), close:()=>_workspaceController.closeDialog() },
    { name:'底部菜单', open:()=>!!_dockSheetMode, close:()=>setDockSheet('') },
    { name:'Story 分享', open:()=>_storyController?.isOpen(), close:()=>_storyController.close() },
    { name:'工具箱', open:()=>_toolsController?.isOpen(), close:()=>_toolsController.back() },
    { name:'投影控制台面板', open:()=>projState.panel?.classList.contains('open'), close:()=>projState.projWin&&!projState.projWin.closed?projCloseProjector():projClosePanel() },
    /* 走 closeNoticeModal 而不是自己摘 class：它还要把 body.overflow 解回去，
       只摘 class 的话弹窗关了、整页却还锁着滚不动。 */
    { name:'版权声明弹窗',   open:()=>$('ml-notice-modal')?.classList.contains('open'),
      close:()=>closeNoticeModal() },
    { name:'图片灯箱',       open:()=>$('ml-lightbox')?.classList.contains('open'),
      close:()=>$('ml-lightbox').classList.remove('open') },
    { name:'变调/变速面板',  open:()=>$('ml-audio-panel')?.classList.contains('open'),
      close:()=>_mpSetPanelOpen(false) },
    { name:'播放器全屏',     open:()=>$('ml-player-view')?.classList.contains('open'),
      close:()=>_mpSetExpanded(false) },
    { name:'播放列表抽屉',   open:()=>$('ml-playlist-drawer')?.classList.contains('open'),
      close:()=>_mpSetPlaylistOpen(false) },
    { name:'筛选抽屉',       open:()=>$('ml-filter-drawer')?.classList.contains('open'),
      close:()=>setFilterPanelOpen(false) },
    /* 移调面板：以前整个漏了。这里不去手改 class，而是点回那颗 .sw-tog——
       开关本来就是同一颗按钮，走它的 click 才能顺带同步按钮高亮和 fitRows 重排。 */
    { name:'移调面板',       open:()=>!!root.querySelector('.sw-wrap > .sw-panel.open:not(.ml-structured-only), .sw-wrap > .sw-panel.ml-structured-only.show-key-controls'),
      close:()=>root.querySelector('.sw-wrap > .sw-panel.open:not(.ml-structured-only), .sw-wrap > .sw-panel.ml-structured-only.show-key-controls')?.closest('.sw-wrap')?.querySelector('.sw-tog')?.click() },
    { name:'节拍器',         open:()=>{const p=detail?.querySelector('.ml-met-pop');return !!(p&&!p.hidden);},
      close:()=>{detail?.querySelectorAll('.ml-met-pop').forEach(p=>{p.hidden=true;});detail?.querySelector('[data-act="metro"]')?.classList.remove('is-on');} },
    { name:'歌曲详情',       open:()=>detail?.classList.contains('open'), close:()=>closeDetail() },
  ];

  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return;
    if(ESC_YIELD.some(sel=>document.querySelector(sel))) return;   // 归共享块自己管，放行
    const layer=ESC_LAYERS.find(l=>{ try{ return l.open(); }catch(_){ return false; } });
    if(!layer) return;                                             // 没有可关的层，别拦
    e.preventDefault();
    e.stopImmediatePropagation();   // 只关这一层：拦住后面 5 个冒泡监听器，免得一次关掉两层
    layer.close();
  },true);
  $('ml-filter-open')?.addEventListener('click',()=>setFilterPanelOpen(true));
  $('ml-filter-close')?.addEventListener('click',()=>setFilterPanelOpen(false));
  $('ml-filter-backdrop')?.addEventListener('click',()=>setFilterPanelOpen(false));
  $('ml-filter-done')?.addEventListener('click',()=>setFilterPanelOpen(false));
  $('ml-filter-reset')?.addEventListener('click',()=>{
    _filterItemQuery='';$('ml-filter-search').value='';
    intentFilter='全部'; sourceFilter='全部'; albumFilter='全部'; toneFilter=[];
    speedFilter='全部'; eraFilter='全部';
    browseMode='songs';
    render();
  });
  $('ml-nav-search')?.addEventListener('click',()=>handleNav('search'));
  $('ml-nav-settings')?.addEventListener('click',cycleMusicTheme);
  $('ml-weather-pill')?.addEventListener('click',updateWorshipGreeting);
  $('ml-playlist-backdrop')?.addEventListener('click',()=>_mpSetPlaylistOpen(false));
  $('ml-playlist-close')?.addEventListener('click',()=>_mpSetPlaylistOpen(false));
  $('ml-playlist-clear')?.addEventListener('click',_mpClearQueue);
  $('ml-playlist-shuffle')?.addEventListener('click',_mpStartShuffle);
  root.querySelectorAll('[data-nav]').forEach(btn=>{
    btn.addEventListener('click',e=>{
      const nav=e.currentTarget.dataset.nav;
      if(nav) handleNav(nav);
    });
  });
  $('ml-detail-save')?.addEventListener('click',()=>{const song=songs.find(item=>item.id===_activeDetailSongId);if(song)_workspaceController?.saveSong(song);});
  $('ml-detail-favorite')?.addEventListener('click',()=>{
    const song=songs.find(s=>s.id===_activeDetailSongId);
    if(song) toggleFavorite(song);
  });
  $('ml-detail-service')?.addEventListener('click',()=>{
    const song=songs.find(s=>s.id===_activeDetailSongId);
    if(song) toggleServiceUsed(song);
  });
  $('ml-detail-share')?.addEventListener('click',()=>{
    const song=songs.find(s=>s.id===_activeDetailSongId);
    if(song) shareSong(song);
  });
  $('ml-player-share')?.addEventListener('click',()=>{
    const song=_mpCurrentSong||_mpSongs[_mpIdx];
    if(song) shareSong(song);
  });
  $('ml-detail-projection')?.addEventListener('click',()=>{ensurePinyinPro();const id=_activeDetailSongId;projOpenStudio();const index=projState.setlist.findIndex(item=>item.t==='song'&&item.id===id);if(index<0&&id)projAddToSetlist(id);else if(index>=0){projState.pendingItem=projState.setlist[index].uid;projRebuild();}});
  $('ml-side-projection')?.addEventListener('click',()=>{ensurePinyinPro();projOpenStudio();});
  $('ml-hero-projection')?.addEventListener('click',()=>{ensurePinyinPro();projOpenStudio();});
  const AUTO_SONG_SYNC_MS=60000;
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&projState.projWin&&projState.projWin.closed) projMarkProjectorGone();
    if(!document.hidden&&navigator.onLine!==false&&Date.now()-(loadSongs._lastSyncAt||0)>=AUTO_SONG_SYNC_MS){
      loadSongs({silent:true}).catch(()=>{});
    }
  });
  window.addEventListener('online',()=>{
    if(Date.now()-(loadSongs._lastSyncAt||0)>=10000){
      loadSongs({silent:true}).catch(()=>{});
    }
  });
  bindWorshipPicksEffects();
  updateWorshipGreeting();
  setInterval(updateWorshipGreeting,60000);
  $('ml-nav-theme')?.addEventListener('click',cycleMusicTheme);
  initTouchDock();

  /* 带一个动作按钮的 toast。普通 showToast 用 textContent 覆写，
     所以下一次普通提示会自动把这里塞进去的按钮冲掉，不用额外清理。 */
  function showToastAction(text,label,fn,ms){
    const t=$('ml-toast');
    if(!t) return;
    t.innerHTML='';
    const span=document.createElement('span');
    span.textContent=text;
    const btn=document.createElement('button');
    btn.type='button'; btn.className='ml-toast-action'; btn.textContent=label;
    btn.addEventListener('click',()=>{
      t.classList.remove('show');
      clearTimeout(showToast._timer);
      fn();
    });
    t.appendChild(span); t.appendChild(btn);
    t.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer=setTimeout(()=>t.classList.remove('show'), ms||7000);
  }

  function showToast(text){
    const t=$('ml-toast');
    if(!t) return;
    t.textContent=text;
    t.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer=setTimeout(()=>t.classList.remove('show'),1800);
  }

  /* ═══════════ CECP-PROJECTION v1 BEGIN (投影模式「控制台」侧) ═══════════
     投影输出 = 独立 pptlib 式全屏页 projection.html(不加载 musiclib.js)。
     通信: BroadcastChannel 优先, storage 事件兜底; 消息带递增 v。
     渲染复用: 控制台用 renderScore 同款原语(projBuildRow)把整首渲成逐行 HTML,
     经 bus 推给投影页注入(投影页 <link musiclib.css> + #music-library 包裹命中作用域样式);
     分页在投影页按屏幕高度算, 翻页/开关回报控制台。移调/开关变化 -> 控制台重推 content。 */
  // Keep semantic sections and alternate stanzas shared by practice and projection.
  function buildLyricSections(song){
    const labelName=value=>{
      const text=String(value||'').trim();
      const types=[[/^(?:pre[-\s]?chorus|预副歌|导歌)(\s*\d*)$/i,'预副歌 Pre-Chorus'],[/^(?:chorus|副歌)(\s*\d*)$/i,'副歌 Chorus'],[/^(?:verse|主歌)(\s*\d*)$/i,'主歌 Verse'],[/^(?:bridge|桥段|过渡)(\s*\d*)$/i,'桥段 Bridge'],[/^(?:intro|前奏)(\s*\d*)$/i,'前奏 Intro'],[/^(?:interlude|间奏)(\s*\d*)$/i,'间奏 Interlude'],[/^(?:outro|ending|tag|尾声|尾奏|结尾)(\s*\d*)$/i,'尾声 Outro']];
      for(const [pattern,name] of types){const match=text.match(pattern);if(match)return name+(match[1].trim()?' '+match[1].trim():'');}
      return '';
    };
    const clean=value=>{
      const raw=String(value||'');
      return (song.align==='strict'?CecpStrictAlign.strictLyricPlain(raw):spStripTokens(raw)).replace(/[ㅤ　]+/g,'').replace(/ {2,}/g,' ').trim();
    };
    const voltaNums=cell=>{
      const m=String(cell?.n||'').match(/\[v(\d+(?:[.,、-]\d+)*|:\s*[^\s\]]+)/);
      if(!m)return null;
      return (m[1].match(/\d+/g)||[]).map(Number).filter(n=>n>0);
    };
    const rowSegs=row=>(typeof choralPrimaryLyricSegs==='function')?choralPrimaryLyricSegs(row):(Array.isArray(row)?row:(Array.isArray(row?.line)?row.line:[]));
    const parts=[];
    for(const section of song.sections||[]){
      let part={name:labelName(section.name)||(section.name!==song.title?section.name:'')||'歌词',rows:[]};
      const change=name=>{if(part.rows.length)parts.push(part);part={name,rows:[]};};
      for(const row of section.lines||[]){
        const cells=rowSegs(row);
        const leading=cells.find(cell=>cell?.style!=='jump'&&Number.isFinite(cell?.dx)&&cell.dx<=100&&labelName(cell.label));
        if(leading)change(labelName(leading.label));
        const trailingIdx=cells.findIndex(cell=>cell!==leading&&cell?.style!=='jump'&&typeof cell?.label==='string'&&labelName(cell.label));
        const hasLyricAfterTrailing=trailingIdx>=0&&cells.slice(trailingIdx+1).some(c=>c&&typeof c==='object'&&typeof c.label!=='string');
        let splitIdx=-1;
        if(trailingIdx>0&&!hasLyricAfterTrailing){
          for(let ci=trailingIdx-1;ci>=1;ci--){
            const prev=cells[ci-1];
            if(prev&&typeof prev==='object'&&/(\|\||:\||\]v)/.test(String(prev.n||'')+' '+String(prev.b||''))){
              splitIdx=ci;
              break;
            }
          }
        }
        let buffer=[];
        const flush=()=>{if(buffer.length){part.rows.push(buffer);buffer=[];}};
        cells.forEach((cell,idx)=>{
          if(!cell||typeof cell!=='object')return;
          if(idx===splitIdx){
            flush();
            change(labelName(cells[trailingIdx].label));
          }
          if(typeof cell.label==='string'){
            const name=cell.style==='jump'?'':labelName(cell.label);
            if(name&&cell!==leading&&idx!==trailingIdx){flush();change(name);}
          }else buffer.push(cell);
        });
        flush();
      }
      if(part.rows.length)parts.push(part);
    }
    const result=[];
    for(const part of parts){
      const allCells=part.rows.flat();
      const keys=songLyricKeys(Object.assign({},...allCells));
      const lanes=keys.filter(key=>part.rows.some(row=>row.some(cell=>clean(cell[key]))));
      const hasV1=allCells.some(c=>{const v=voltaNums(c);return v&&v.includes(1)&&clean(c.lyric);});
      const hasV2=allCells.some(c=>{const v=voltaNums(c);return v&&v.some(n=>n>=2)&&(clean(c.lyric2)||clean(c.lyric));});
      const pairedVolta=lanes.length>1&&hasV1&&hasV2;
      for(const key of lanes){
        const stanza=keys.indexOf(key)+1;
        const rawLines=part.rows.map(row=>{
          const rowHasLaneKey=row.some(c=>clean(c[key]));
          const rowIsIntroPickup=row.some(c=>{const cv=voltaNums(c);return cv&&cv.includes(1)&&!clean(c.lyric);})&&!row.some(c=>clean(c.lyric2));
          return row.map(cell=>{
            let v=pairedVolta?voltaNums(cell):null;
            if(rowIsIntroPickup&&v&&v.includes(2)&&!v.includes(1))v=[1];
            if(v&&v.length&&!v.includes(stanza))return '';
            const primary=clean(cell[key]);
            let text=(v&&v.length&&v.includes(stanza))?(primary||clean(cell.lyric)):(primary||(!rowHasLaneKey?clean(cell.lyric):''));
            if(v&&v.includes(1)&&stanza===1&&/:[\|]/.test(String(cell.n||''))){
              text=text.replace(/([。！？!?\.]+)[\s\u3000]*[\u4e00-\u9fa5]{1,3}$/,'$1');
            }
            return text;
          }).reduce((text,next)=>text+(/[a-z0-9]$/i.test(text)&&/^[a-z0-9]/i.test(next)?' ':'')+next,'').trim();
        }).filter(Boolean);
        const lines=[];
        for(let i=0;i<rawLines.length;i++){
          const cur=rawLines[i];
          if(/^[\u4e00-\u9fa5]{1,2}$/.test(cur)&&i+1<rawLines.length){
            rawLines[i+1]=cur+rawLines[i+1];
          }else lines.push(cur);
        }
        if(!lines.length)continue;
        result.push({name:part.name+(lanes.length>1?' · 第'+stanza+'段':''),lines});
      }
    }
    return result;
  }
  const PROJ_CH_NAME='cecp:musiclib:projection:v1';
  const PROJ_SETTINGS_KEY='cecp:musiclib:projection:settings:v1';
  const PROJ_BUS_KEY='cecp:musiclib:projection:bus:v1';
  const PROJ_TOGGLE_DEFS=[['chord','和弦'],['jianpu','简谱'],['lyric','歌词'],['pinyin','拼音']];
  const PROJ_LAYER_DEFS=[['n','简谱',0.6,2],['lyric','歌词',0.6,2],['chord','和弦',0.4,3],['pinyin','拼音',0.5,2.5],['gap','行距',0.4,3]];
  const PROJ_BG_PRESETS={
    warm:{label:'暖阳',css:'linear-gradient(135deg,#8a4b2f 0%,#a86a44 28%,#7a6a72 60%,#3f4a5e 100%)'},
    night:{label:'深蓝',css:'linear-gradient(160deg,#0b1830 0%,#122844 55%,#0a1220 100%)'},
    black:{label:'纯黑',css:'#000'}
  };
  /* 默认参数(唯一真源): projState 初始化 + 「恢复默认」都用它, 免得两处各写一份日后走样。
     只含全局显示参数; 背景/字体色是「每首歌各自设的内容选择」, 不在恢复范围内(免得一键把每首歌的设置抹掉)。 */
  const PROJ_DEFAULTS={
    toggles:{chord:true,jianpu:true,lyric:true,pinyin:true},
    aspect:'16:9',
    fontScale:1.3,
    layer:{n:1,lyric:1,chord:1,pinyin:1,gap:1},clockSize:32
  };
  const PROJ_AUDIENCE_DEFAULTS={fontScale:1.5,linesPerPage:4,textAlign:'center',verticalAlign:'center',margin:4,weight:600,overlay:0.3,showSection:true};
  const projState={
    toggles:Object.assign({},PROJ_DEFAULTS.toggles),
    aspect:PROJ_DEFAULTS.aspect,fontScale:PROJ_DEFAULTS.fontScale,
    bg:{mode:'warm',css:PROJ_BG_PRESETS.warm.css,image:null}, // 默认背景(新歌/无当前项时)
    textColor:'#ffffff', // 全局字体色(默认白+阴影)
    // 倍率(1=原始): 和弦大小(chord) / 行距(gap)
    layer:Object.assign({},PROJ_DEFAULTS.layer),
    presentation:'lyrics',
    audience:Object.assign({},PROJ_AUDIENCE_DEFAULTS),
    scoreLayout:Object.assign({},PROJ_AUDIENCE_DEFAULTS,{fontScale:1.3}),
    clockSize:32,layouts:{},editing:false,selectedObject:'',
    sessionId:projUid(),livePayload:null,livePageKey:'',undo:[],redo:[],templates:[],scope:'item',
    screenDetails:null,screenPreference:'auto',screenMessage:'连接显示器后，可自动选择副屏。',
    activeScreen:null,projectorReady:false,projectorFullscreen:false,launching:false,
    bgImages:{}, // imgKey -> dataURL 内存缓存(真身在 IndexedDB)
    setlist:[],studio:null,
    pages:[],pageIdx:0,blank:false,songId:'',songTitle:'',
    ver:0,projWin:null,watchTimer:0,panel:null,bus:null,statusEl:null,pageEl:null,enterBtn:null
  };
  /* 背景图存 IndexedDB(localStorage 放不下大图) */
  function projIdb(){
    return new Promise((res,rej)=>{
      let r; try{ r=indexedDB.open('cecp-musiclib-projection',1); }catch(e){ rej(e); return; }
      r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('kv'); }catch(_){} };
      r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
    });
  }
  function projIdbPut(k,v){ return projIdb().then(db=>new Promise((res,rej)=>{ const tx=db.transaction('kv','readwrite'); tx.objectStore('kv').put(v,k); tx.oncomplete=()=>res(); tx.onerror=()=>rej(tx.error); })).catch(()=>{}); }
  function projIdbGet(k){ return projIdb().then(db=>new Promise(res=>{ const tx=db.transaction('kv','readonly'); const rq=tx.objectStore('kv').get(k); rq.onsuccess=()=>res(rq.result||null); rq.onerror=()=>res(null); })).catch(()=>null); }
  function projLoadSettings(){
    try{
      const s=JSON.parse(localStorage.getItem(PROJ_SETTINGS_KEY)||'{}')||{};
      if(s.toggles&&typeof s.toggles==='object'){
        PROJ_TOGGLE_DEFS.forEach(([k])=>{ if(typeof s.toggles[k]==='boolean')projState.toggles[k]=s.toggles[k]; });
      }
      if(s.aspect==='4:3'||s.aspect==='16:9') projState.aspect=s.aspect;
      if(typeof s.fontScale==='number'&&s.fontScale>0) projState.fontScale=Math.max(0.6,Math.min(2.6,s.fontScale));
      if(s.bgMode&&(PROJ_BG_PRESETS[s.bgMode]||s.bgMode==='image')){
        projState.bg.mode=s.bgMode;
        if(PROJ_BG_PRESETS[s.bgMode]) projState.bg.css=PROJ_BG_PRESETS[s.bgMode].css;
      }
      if(typeof s.textColor==='string'&&/^#[0-9a-f]{3,8}$/i.test(s.textColor)) projState.textColor=s.textColor;
      if(s.layer&&typeof s.layer==='object'){
        PROJ_LAYER_DEFS.forEach(([k,,mn,mx])=>{ const v=Number(s.layer[k]); if(v>0) projState.layer[k]=Math.max(mn,Math.min(mx,v)); });
      }
      if(s.presentation==='score'||s.presentation==='lyrics')projState.presentation=s.presentation;
      if(s.audience&&typeof s.audience==='object'){
        for(const key of Object.keys(projState.audience))projSetAudienceValue(key,s.audience[key]);
      }
      if(s.scoreLayout&&typeof s.scoreLayout==='object'){
        for(const key of Object.keys(projState.scoreLayout))projSetAudienceValue(key,s.scoreLayout[key],projState.scoreLayout);
      }
      if(Number.isFinite(s.clockSize))projState.clockSize=Math.max(16,Math.min(72,s.clockSize));
      if(s.layouts&&typeof s.layouts==='object'){
        for(const [key,objects] of Object.entries(s.layouts).slice(-200)){
          if(!/^p[\w-]+$/.test(key)||!objects||typeof objects!=='object')continue;
          const clean={};
          for(const [id,value] of Object.entries(objects).slice(0,50)){
            if(!/^[\w-]+$/.test(id)||!value||!['dx','dy','scale'].every(k=>Number.isFinite(value[k])))continue;
            clean[id]=projCleanObjectEdit(value);
          }
          projState.layouts[key]=clean;
        }
      }
      if(typeof s.screenPreference==='string')projState.screenPreference=s.screenPreference;
    }catch(_){}
  }
  function projSaveSettings(){
    if(projSaveSetlist()===false)return false;
    try{
      const prev=JSON.parse(localStorage.getItem(PROJ_SETTINGS_KEY)||'{}')||{};
      prev.toggles=Object.assign({},prev.toggles,projState.toggles);
      prev.aspect=projState.aspect; prev.fontScale=projState.fontScale;
      prev.bgMode=projState.bg.mode; // 图片本身存 IndexedDB, 这里只存模式
      prev.textColor=projState.textColor;
      prev.layer=Object.assign({},prev.layer,projState.layer);
      prev.presentation=projState.presentation;prev.audience=Object.assign({},projState.audience);
      prev.scoreLayout=Object.assign({},projState.scoreLayout);prev.clockSize=projState.clockSize;
      prev.layouts=Object.fromEntries(Object.entries(projState.layouts).slice(-200));
      prev.screenPreference=projState.screenPreference;
      localStorage.setItem(PROJ_SETTINGS_KEY,JSON.stringify(prev));return true;
    }catch(_){return false;}
  }
  function projMakeBus(){
    const suffix=projState.sessionId?':'+projState.sessionId:'',channel=PROJ_CH_NAME+suffix,busKey=PROJ_BUS_KEY+suffix;
    let bc=null;
    try{ if(typeof BroadcastChannel!=='undefined') bc=new BroadcastChannel(channel); }catch(_){}
    const listeners=new Set();
    function handle(msg){ if(msg&&msg.__cecpProj) listeners.forEach(fn=>{try{fn(msg);}catch(_){}}); }
    if(bc) bc.onmessage=e=>handle(e.data);
    const onStorage=e=>{ if(e.key!==busKey||!e.newValue)return; try{handle(JSON.parse(e.newValue));}catch(_){} };
    window.addEventListener('storage',onStorage);
    return {
      send(msg){
        msg.__cecpProj=true;
        if(bc){ try{bc.postMessage(msg);return;}catch(_){} }
        try{ localStorage.setItem(busKey,JSON.stringify(Object.assign({_ts:Date.now()},msg))); }catch(_){}
      },
      on(fn){ listeners.add(fn); return ()=>listeners.delete(fn); },
      close(){ try{bc&&bc.close();}catch(_){} window.removeEventListener('storage',onStorage); listeners.clear(); }
    };
  }
  function projEnsureBus(){
    if(projState.bus) return projState.bus;
    const bus=projMakeBus();
    bus.on(msg=>{
      if(msg.role==='console') return;               // 忽略自己(storage 兜底会回读)
      if(msg.t==='hello'){
        projPushPage();if(!projState.launching)projLaunchMessage(!projState.projectorFullscreen,false);return;
      }
      if(msg.t==='display-status'){
        projState.projectorReady=true;projState.projectorFullscreen=msg.fullscreen===true;
        projUpdateStatus();return;
      }
      if(msg.t==='nav'){ if(projState.studio?.classList.contains('open'))projLiveNav(msg.action==='prev'?-1:1);else projNav(msg.action==='prev'?-1:1); return; } // 投影屏自己翻页 -> 同步过来
      if(msg.t==='bye'){ projMarkProjectorGone(); return; }
    });
    projState.bus=bus;
    return bus;
  }
  function projBusSend(msg){ msg.role='console'; msg.v=++projState.ver; projEnsureBus().send(msg); }
  /* 当前调 = 跟随详情页(存 song-state.lastKey), 不依赖 openDetail 闭包 */
  function projCurKey(song){ const s=getSongState(song.id)||{}; return s.lastKey||song.origKey||'C'; }
  /* 整句拼音(pinyin-pro)：type:'all' 逐字对齐(含非中文,isZh 标记)，多音字按词消歧。
     库没加载/异常时返回 null，调用方走旧字典逐字兜底。 */
  function cecpPinyinAll(text,toneType){
    try{
      if(window.pinyinPro&&typeof window.pinyinPro.pinyin==='function'){
        return window.pinyinPro.pinyin(String(text||''),{type:'all',toneType:toneType||'none'});
      }
    }catch(_){}
    return null;
  }
  /* 逐字拼音: 占位/空格 -> 空串; 非中文字母数字原样。
     只用 pinyin-pro（按词消歧: 音乐/银行/重复/长阔 等不再注错）。
     带声调(toneType:'symbol')；拼音层字体栈已移除无声调字形的 FZKTPY，
     改用系统楷体→衬线体回退，两者都有完整 āáǎà 字形，不会混排。 */
  function projPinyinSyllables(text){
    const clean=spStripTokens(String(text||''));
    const all=cecpPinyinAll(clean,'symbol');   // 带声调；字体栈已换成含声调字形的(见 musiclib.css 拼音层)
    if(all){
      return all.map(it=>{
        const ch=it.origin;
        if(ch==='ㅤ'||ch==='　'||ch===' '||ch===' ') return '';
        if(it.isZh) return it.pinyin||'';
        if(/[a-z0-9]/i.test(ch)) return ch;
        return '';
      });
    }
    return [];   // pinyin-pro 没加载 -> 不注拼音（不再用旧字典兜底）
  }
  /* 复用 renderScore 的逐段渲染原语, 按四开关裁层 + 每段各配拼音层。产出一整行 DOM。 */
  /* ── 严格对位（align:"strict"）渲染分支（musiclib）──────────────────────────
     复用现有字形原语（parseJpToken/makeBarline/makeTimeSignature）+ CecpStrictAlign，
     不另建渲染器；每音位一列（和弦/简谱/歌词三层居中共轴）。openDetail 详情谱 +
     projBuildRow 投影 共用；老分支完全不动。弧线/连音( ){3}~ 归 Phase4。
     show={chord,jianpu,lyric,pinyin}：详情全开；投影按 tg 开关。 */
  function ensureStrictCssML(){
    if(document.getElementById('ml-strict-css'))return;
    const s=document.createElement('style');s.id='ml-strict-css';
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
      '.prev-seg.p-slot .p-lyric{text-align:center;padding:0 1px;}',
      '.prev-seg.p-slot .p-lyric .p-punct{display:inline-block;width:0;overflow:visible;white-space:pre;pointer-events:none;}',
      '.prev-seg.p-slot.p-punct-gap{margin-right:8px;}',
      '.prev-seg.p-barslot{min-width:0;margin:0 3px;}',
      '.strict-label-row{display:block;margin:0 0 2px;line-height:1;}'
    ].join('');
    (document.head||document.documentElement).appendChild(s);
  }
  const STRICT_BARS_ML={'|':1,'||':1,'||/':1,'|]':1,'|:':1,':|':1,'|:|':1,'fine':1,'dc':1,'ds':1,'coda':1,'segno':1};
  function buildStrictSegColumnsML(seg, st, useFlat, bold, container, show){
    ensureStrictCssML();
    show=show||{chord:true,jianpu:true,lyric:true,pinyin:false};
    const toks=CecpStrictAlign.tokenizeN(seg.n||'');
    const lyricFields=songLyricRows(seg);
    const aligned=CecpStrictAlign.alignRow(seg.n||'', seg.chord||'', lyricFields);
    const nLy=show.lyric?aligned.lyrics.length:0;
    function lyCls(j){return 'p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+(show.pinyin?' p-lyric-py':'')+(bold?' bold':'');}
    let slot=0, pendingSlurOpen=0, pendingSlurClose=0, pendingTupletN=0, lastSlotCol=null;
    toks.forEach(function(tok){
      if(tok==='!'){const lc=container.lastElementChild;if(lc)lc.setAttribute('data-bb','1');return;}  // 断梁标记
      const _nnav=noteNavOf(tok);if(_nnav){attachNoteNavMark(container.lastElementChild,_nnav);return;}   // *coda/*segno/… 挂在前一个音位的音符上方
      if(CecpStrictAlign.isDualAtom(tok)){
        const col=_div('prev-seg p-slot');
        if(pendingSlurOpen){col.setAttribute('data-slur-open',pendingSlurOpen);pendingSlurOpen=0;}
      var _isSp=(tok==='sp'||tok==='sp_'||tok==='sp__'||tok==='sp___');if(_isSp)col.setAttribute('data-sp','1');
      if(pendingSlurClose&&!_isSp){col.setAttribute('data-tie-close',((+col.getAttribute('data-tie-close'))||0)+pendingSlurClose);pendingSlurClose=0;}   // ~ 收口跳过 sp(同老版 layoutJpArcs：原子不含 sp)
        if(pendingTupletN){col.setAttribute('data-tuplet-open',pendingTupletN);pendingTupletN=0;}
        if(show.chord){
          const chVal=aligned.chords[slot];
          const c=_div('p-chord'+(chVal?'':' empty'));
          if(chVal){
            c.dataset.sourceChord=chVal;
            const stack=CecpStrictAlign.splitChordStack(chVal);
            if(stack.length<=1){ setChordContentEx(c,trChordEx(chVal,st,useFlat,trChord),setChordContent); chordChipDecorate(c); }
            else { c.classList.add('p-chord-multi'); stack.slice().reverse().forEach(function(sym){const ln=_div('p-chord-stk');setChordContentEx(ln,trChordEx(sym,st,useFlat,trChord),setChordContent);chordChipDecorate(ln);c.appendChild(ln);}); }
          } else { setChordContentEx(c,' ',setChordContent); }
          chordFitPrepare(c);      // CECP-CHORD-FIT：拆成「前两字(对中) + 尾巴(零宽右延伸)」
          col.appendChild(c);
        }
        const nWrap=_div('p-n'); if(show.jianpu)nWrap.appendChild(parseJpToken(tok)); col.appendChild(nWrap);
        for(let j=0;j<nLy;j++){const lv=aligned.lyrics[j][slot];const l=_div(lyCls(j));if(lv==null){setLyricContentEx(l,' ',setLyricContent);}else{const lsp=CecpStrictAlign.splitTrailingPunct(lv);if(lsp.punct){setLyricContentEx(l,normLyricText(lsp.base||' '),setLyricContent);const pun=document.createElement('span');pun.className='p-punct';pun.textContent=lsp.punct;l.appendChild(pun);}else{setLyricContentEx(l,normLyricText(lv),setLyricContent);}}col.appendChild(l);}
        if(col.querySelector('.p-punct'))col.classList.add('p-punct-gap');   // 悬挂标点后留一点空间
        container.appendChild(col);
        slot++;lastSlotCol=col;
      } else if(isBarlineTok(tok)){
        const b=_div('prev-seg p-slot p-barslot');
        if(show.chord){const bc=_div('p-chord empty');setChordContentEx(bc,' ',setChordContent);b.appendChild(bc);}
        const bn=_div('p-n');bn.appendChild(makeBarline(tok));b.appendChild(bn);
        for(let j=0;j<nLy;j++){const bl=_div(lyCls(j));setLyricContentEx(bl,' ',setLyricContent);b.appendChild(bl);}
        container.appendChild(b);
      } else if(extractInlineTimeSignToken(tok)){
        const t=_div('prev-seg p-slot p-barslot');
        if(show.chord){const tc=_div('p-chord empty');t.appendChild(tc);}
        const tn=_div('p-n');tn.appendChild(makeTimeSignature(extractInlineTimeSignToken(tok)));t.appendChild(tn);
        for(let j=0;j<nLy;j++){const tl=_div(lyCls(j));t.appendChild(tl);}
        container.appendChild(t);
      } else if(tok==='('||tok==='(['){ pendingSlurOpen++; }
      else if(tok===')'||tok==='])'){ if(lastSlotCol)lastSlotCol.setAttribute('data-slur-close',((+lastSlotCol.getAttribute('data-slur-close'))||0)+1); }
      else if(tok==='{3'||tok==='{5'){ pendingTupletN=parseInt(tok.slice(1),10); }
      else if(tok==='}'){ if(lastSlotCol)lastSlotCol.setAttribute('data-tuplet-close','1'); }
        else if(tok.charAt(0)==='~'){var tieSpan=jpTieSpan(tok)||1;var tieCols=[].slice.call(container.querySelectorAll('.prev-seg.p-slot')).filter(function(c){return !c.classList.contains('p-barslot')&&!c.getAttribute('data-sp');});var tieStart=tieCols[tieCols.length-tieSpan];if(tieStart){tieStart.setAttribute('data-tie-open',((+tieStart.getAttribute('data-tie-open'))||0)+1);pendingSlurClose++;}}
    });
  }
  /* 严格对位「连梁」：相邻下划线音位补齐减时线贴上；小节线/sp/非下划线天然断开。
     幂等；在 justifyScoreRows 之后、缩放之前跑（自然坐标 scale≈1）。 */
  function connectStrictBeams(row){
    if(!row)return;
    const slots=[].slice.call(row.querySelectorAll('.prev-seg.p-slot'));
    slots.forEach(c=>{[].forEach.call(c.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line'),u=>{u.style.right='';u.style.left='';});});
    ['jp-u1-line','jp-u2-line','jp-u3-line'].forEach(cls=>{
      for(let i=0;i<slots.length-1;i++){
        const a=slots[i],b=slots[i+1];
        if(a.classList.contains('p-barslot')||b.classList.contains('p-barslot'))continue;
        if(a.getAttribute('data-bb'))continue;  // 断梁标记
        const ua=a.querySelector('.'+cls),ub=b.querySelector('.'+cls);
        if(!ua||!ub)continue;
        const ra=ua.getBoundingClientRect(),rb=ub.getBoundingClientRect();
        let scale=ua.offsetWidth?(ra.width/ua.offsetWidth):1;if(!scale)scale=1;
        const gap=(rb.left-ra.right)/scale;
        if(gap>0.3)ua.style.right=(-(gap+1))+'px';
      }
    });
  }
  /* 严格对位：连音线弧 + 三连音括号。外层弧高、内层弧低（内层在外层里面）。 */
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
  function layoutStrictArcs(row){
    if(!row)return;
    const prev=row.querySelector('.strict-arc-svg');if(prev)prev.remove();
    [].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),ch=>{ch.style.marginBottom='';});  // 清上次抬升
    const slots=[].slice.call(row.querySelectorAll('.prev-seg.p-slot')).filter(c=>!c.classList.contains('p-barslot'));
    if(!slots.length)return;
    const stack=[],ystack=[],groups=[],tstack=[],tups=[];
    slots.forEach((col,i)=>{
      const so=(+col.getAttribute('data-slur-open'))||0, sc=(+col.getAttribute('data-slur-close'))||0;
      const to=(+col.getAttribute('data-tuplet-open'))||0, tc=col.getAttribute('data-tuplet-close');
      for(let k=0;k<so;k++)stack.push(i);
      for(let k=0;k<sc;k++){const st=stack.pop();if(st!=null)groups.push({s:st,e:i});}
      const yc=(+col.getAttribute('data-tie-close'))||0, yo=(+col.getAttribute('data-tie-open'))||0;
      for(let k=0;k<yc;k++){const yt=ystack.pop();if(yt!=null)groups.push({s:yt,e:i,tie:1});}
      for(let k=0;k<yo;k++)ystack.push(i);
      if(to)tstack.push({i:i,n:to});
      if(tc){const tt=tstack.pop();if(tt)tups.push({s:tt.i,e:i,n:tt.n});}
    });
    if(!groups.length&&!tups.length)return;
    const probe=slots[0].querySelector('.jp-num');let scale=1;
    if(probe&&probe.offsetWidth){const pr=probe.getBoundingClientRect();scale=pr.width/probe.offsetWidth;}
    if(!scale)scale=1;
    const box=col=>{const el=col.querySelector('.jp-num')||col.querySelector('.jp-plain-sym')||col.querySelector('.p-n')||col;const r=el.getBoundingClientRect(),rr=row.getBoundingClientRect();const _od=col.querySelector('.jp-dot-top');const _or=(_od&&_od.getBoundingClientRect().height)?_od.getBoundingClientRect():null;const _t=(_or&&_or.top<r.top)?_or.top:(r.top+Math.min(2.5,r.height*0.12));return {cx:(r.left+r.width/2-rr.left)/scale,top:(_t-rr.top)/scale};};
    let lyLim0=-Infinity;if(row.previousElementSibling){const rrT0=row.getBoundingClientRect().top;[].forEach.call(row.previousElementSibling.querySelectorAll('.p-lyric,.ch-ly-cell'),el=>{const lr=el.getBoundingClientRect();if(lr.height>0)lyLim0=Math.max(lyLim0,(lr.bottom-rrT0)/scale);});}
    computeStrictArcLifts(groups,tups);
    const ARCH=6.5,STK=1.4,GAP=0.8,ASTEP=5.5;let reserve=0;
    groups.forEach(g=>{reserve=Math.max(reserve,9+g._lift*ASTEP);});
    tups.forEach(g=>{reserve=Math.max(reserve,14+g._lift*ASTEP);});
    [].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),ch=>{if(reserve)ch.style.marginBottom=reserve+'px';});  // 整行和弦统一抬到弧线之上
    const host=document.createElement('div');host.className='strict-arc-svg';
    host.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:4;color:currentColor;';
    groups.forEach(g=>{
      const a=box(slots[g.s]),b=box(slots[g.e]),L=a.cx;let W=b.cx-a.cx,nt=Math.min(a.top,b.top);
      for(let _k=g.s+1;_k<g.e;_k++){const _mt=box(slots[_k]).top;if(_mt<nt)nt=_mt;}
      if(W<8)W=8;
      let top=nt-GAP-ARCH-g._lift*ASTEP,arcH=ARCH;
      if(isFinite(lyLim0)&&top<lyLim0+2){const _cl=lyLim0+2;arcH=Math.max(4,(top+ARCH)-_cl);top=_cl;}
      const div=document.createElement('div');
      div.style.cssText='position:absolute;box-sizing:border-box;pointer-events:none;left:'+L.toFixed(1)+'px;top:'+top.toFixed(1)+'px;width:'+W.toFixed(1)+'px;height:'+arcH.toFixed(1)+'px;border:'+STK+'px solid currentColor;border-bottom:none;border-radius:50% 50% 0 0/100% 100% 0 0;';
      host.appendChild(div);
    });
    tups.forEach(g=>{
      const a=box(slots[g.s]),b=box(slots[g.e]),L=a.cx,W=b.cx-a.cx;let nt=Math.min(a.top,b.top);
      for(let _k=g.s+1;_k<g.e;_k++){const _mt=box(slots[_k]).top;if(_mt<nt)nt=_mt;}
      let top=nt-GAP-ARCH-g._lift*ASTEP,tH=ARCH;
      if(isFinite(lyLim0)&&top<lyLim0+2){const _cl2=lyLim0+2;tH=Math.max(4,(top+ARCH)-_cl2);top=_cl2;}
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
  function projBuildRow(line,st,useFlat,tg,align){
    if(choralIsMultiPartLine(line)){
      const chRow=choralBuildLineRow(line,{
        show:{chord:tg.chord,jianpu:tg.jianpu,lyric:(tg.lyric||tg.pinyin),pinyin:tg.pinyin},
        bold:!!line.b,st,useFlat,
        parseJpToken,makeBarline,makeTimeSignature,
        trChord:(sym,s2,uf)=>trChordEx(sym,s2,uf,trChord),
        setChordContent:(el,tx)=>setChordContentEx(el,tx,setChordContent),
        setLyricContent:(el,tx)=>setLyricContentEx(el,tx,setLyricContent),
        chordChipDecorate,chordFitPrepare,normLyricText,songLyricRows,
        alignRow:CecpStrictAlign.alignRow,tokenizeN:CecpStrictAlign.tokenizeN,
        isDualAtom:CecpStrictAlign.isDualAtom,splitChordStack:CecpStrictAlign.splitChordStack,
        splitTrailingPunct:CecpStrictAlign.splitTrailingPunct
      });
      return chRow;
    }
    const isArr=Array.isArray(line);
    const row=_div('sw-lrow prev-row'+((!isArr&&line.b)?' bold':''));
    const segs=isArr?line:(line.line||[]);
    let voltaWrap=null,voltaWaitEnd=false;
    for(let sgi=0;sgi<segs.length;sgi++){
      const seg=segs[sgi];
      if(!segIsRenderableBlock(seg))continue;
      if(segIsLabelBlock(seg)){ continue; } // 投影不显示 chorus/bridge/pre-chorus/to chorus 等段落标记
      if(align==='strict'){
        const _vs=getVoltaStartLabel(seg.n);
        if(_vs){
          if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
          row.classList.add('has-volta');voltaWrap=document.createElement('span');voltaWrap.className='prev-volta';voltaWrap.setAttribute('data-v',_vs+'.');
          voltaWaitEnd=voltaHasMatchingEnd(segs,sgi);
        }
        buildStrictSegColumnsML(seg,st,useFlat,(!isArr&&line.b),(voltaWrap||row),{chord:tg.chord,jianpu:tg.jianpu,lyric:(tg.lyric||tg.pinyin),pinyin:tg.pinyin});
        if(voltaWrap&&hasVoltaEnd(seg.n)){ voltaWrap.classList.add('closed'); row.appendChild(voltaWrap); voltaWrap=null; voltaWaitEnd=false; }
        else if(voltaWrap&&!voltaWaitEnd){ row.appendChild(voltaWrap); voltaWrap=null; }
        continue;
      }
      const segEl=_div('prev-seg');
      if(tg.chord){
        const chord=document.createElement('div');
        chord.className='p-chord'+(seg.chord?'':' empty');
        setChordContentEx(chord,seg.chord?trChordEx(seg.chord,st,useFlat,trChord):' ',setChordContent);
        chordChipDecorate(chord);
        segEl.appendChild(chord);
      }
      if(tg.jianpu){
        segEl.appendChild(renderNStr(seg.n||'',{inlineTimeSign:getSegInlineTimeSign(seg)}));
      }
      songLyricKeys(seg).forEach((k,j)=>{
        const idx=j+1,suf=j?String(idx):'';
        const text=String(seg[k]||String.fromCharCode(160));
        // 拼音开: 歌词用带声调拼音字体(每字上方自带拼音), 不再另起一行; 拼音关: 普通字体
        if(tg.lyric||tg.pinyin){
          const ly=document.createElement('div');
          ly.className='p-lyric'+(suf?' p-lyric'+suf:'')+(idx>4?' p-lyric-extra':'')+(tg.pinyin?' p-lyric-py':'')+((!isArr&&line.b)?' bold':'');
          setLyricContentEx(ly,normLyricText(text),setLyricContent);
          segEl.appendChild(ly);
        }
      });
      const _vn=getVoltaStartLabel(seg.n);
      if(_vn){
        if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
        row.classList.add('has-volta'); voltaWrap=document.createElement('span'); voltaWrap.className='prev-volta'; voltaWrap.setAttribute('data-v',_vn+'.');
        voltaWaitEnd=voltaHasMatchingEnd(segs,sgi);
      }
      (voltaWrap||row).appendChild(segEl);
      if(voltaWrap&&hasVoltaEnd(seg.n)){ voltaWrap.classList.add('closed'); row.appendChild(voltaWrap); voltaWrap=null; voltaWaitEnd=false; }
      else if(voltaWrap&&!voltaWaitEnd){ row.appendChild(voltaWrap); voltaWrap=null; }
    }
    if(voltaWrap)row.appendChild(voltaWrap);
    return row;
  }
  /* 跟移调页 normalizePreviewRowHeights 一样: 每行把所有简谱音格(.p-n)统一到该行最高音格高度, 底对齐 ->
     和弦/连音弧/房子线(volta)在整行内高度一致、整整齐齐(离屏算好 --row-note-height 烘进 outerHTML)。 */
  /* Keep the ending rail between chords and notes, in unscaled layout coordinates. */
  function positionVoltaRails(scope){
    scoreLayoutChordRows(scope);
    scope.querySelectorAll('.prev-volta,.jp-volta').forEach(house=>{
      delete house.dataset.joined;
      house.style.setProperty('--volta-left','0px');
      scoreApplyVoltaVerse(house);
      const allAtoms=house.querySelectorAll('.jp-wrap,.jp-plain,.jp-bar');
      let first=null,last=null;
      for(let fi=0;fi<allAtoms.length;fi++){if(!allAtoms[fi].classList.contains('jp-sp')){first=allAtoms[fi];break;}}
      for(let ai=allAtoms.length-1;ai>=0;ai--){if(!allAtoms[ai].classList.contains('jp-sp')){last=allAtoms[ai];break;}}
      const strokes=last?.classList.contains('jp-bar')?last.querySelectorAll('.jp-bar-stroke'):[];
      const box=house.getBoundingClientRect(),scale=scoreHeightScale(house);
      let leftIn=0,inset=0;
      if(first&&first!==last&&first.classList.contains('jp-bar')&&scale){
        const fs=first.querySelectorAll('.jp-bar-stroke');
        if(fs.length){
          const fs0=fs[0].getBoundingClientRect(),fs1=fs[fs.length-1].getBoundingClientRect();
          leftIn=Math.max(0,((fs0.left+fs1.right)/2-box.left)/scale-0.75);
        }
      }
      if(strokes.length&&scale){
        const s0=strokes[0].getBoundingClientRect(),s1=strokes[strokes.length-1].getBoundingClientRect();
        const barCenterX=(s0.left+s1.right)/2;
        const closed=house.classList.contains('closed')||house.classList.contains('v-close');
        inset=Math.max(0,(box.right-barCenterX)/scale-(closed?0.75:0));
      }
      house.style.setProperty('--volta-left',leftIn.toFixed(3)+'px');
      house.style.setProperty('--volta-right',inset.toFixed(3)+'px');
    });
    scoreHeightRows(scope).forEach(row=>{
      const houses=[...row.querySelectorAll('.prev-volta,.jp-volta')].filter(house=>!house.parentElement.closest('.prev-volta,.jp-volta'));
      if(houses.length<2)return;
      const top=Math.min(...houses.map(house=>house.getBoundingClientRect().top+(parseFloat(getComputedStyle(house,'::before').top)||0)*scoreHeightScale(house)));
      houses.forEach((house,index)=>{
        const scale=scoreHeightScale(house);if(!scale)return;
        const nested=house.classList.contains('jp-volta');
        const padding=nested?0:parseFloat(getComputedStyle(house).getPropertyValue('--volta-rail'))||0;
        house.style.setProperty(nested?'--jp-volta-top':'--volta-top',((top-house.getBoundingClientRect().top)/scale+padding).toFixed(3)+'px');
        const previous=houses[index-1];
        if(previous&&previous.nextElementSibling===house){
          const before=getComputedStyle(previous,'::before'),previousScale=scoreHeightScale(previous);
          const divider=parseFloat(before.borderRightWidth)||0;
          const join=previous.getBoundingClientRect().right-((parseFloat(before.right)||0)+divider/2)*previousScale;
          house.style.setProperty('--volta-left',((join-house.getBoundingClientRect().left)/scale-(divider?0:0.75)).toFixed(3)+'px');
          if(divider)house.dataset.joined='1';
        }
      });
    });
  }
  function projNormalizeRowHeights(scope){
    if(!scope)return;
    scope.querySelectorAll('.prev-row').forEach(row=>{
      normalizeLyricLanes(row);
      row.style.setProperty('--row-note-height','0px');
      let maxH=0;
      row.querySelectorAll('.p-n').forEach(nl=>{ maxH=Math.max(maxH,Math.ceil(nl.getBoundingClientRect().height||0)); });
      if(maxH)row.style.setProperty('--row-note-height',maxH+'px');
    });
  }
  function projChordCss(){ const el=document.getElementById('cecp-chord-style'); return el?el.textContent:''; }
  /* 分页在控制端做(投影页纯显示): 整首渲成逐行, 离屏测量自然尺寸后按虚拟画布(aspect+字号)贪心装箱。
     离屏挂 #music-library 内让作用域样式生效; setTimeout(非rAF)等连音弧/段标布局(后台标签 rAF 会被暂停)。 */
  let _projSeq=0;
  function projSetlist(){
    if(projState.setlist&&projState.setlist.length) return projState.setlist;
    return projState.songId?[{t:'song',id:projState.songId}]:[];
  }
  const PROJ_SETLIST_KEY='cecp:musiclib:projection:setlist:v1';
  function projSaveSetlist(){
    try{
      const value=JSON.stringify(projState.setlist||[]);localStorage.setItem(PROJ_SETLIST_KEY,value);
      try{sessionStorage.setItem(PROJ_SETLIST_KEY,value);}catch(_){}
      return true;
    }catch(_){return false;}
  }
  function projLoadSetlist(){
    try{
      let own=null;try{own=sessionStorage.getItem(PROJ_SETLIST_KEY);}catch(_){}
      const value=JSON.parse(own??localStorage.getItem(PROJ_SETLIST_KEY)??'[]');
      return Array.isArray(value)?value.filter(item=>item&&['song','scripture','custom'].includes(item.t)).map(item=>({...item,uid:item.uid||projUid()})):[];
    }catch(_){return [];}
  }
  function projSetAudienceValue(key,value,options=projState.audience){
    const ranges={fontScale:[0.6,2.6],linesPerPage:[1,8],margin:[2,12],weight:[400,700],overlay:[0,0.8]};
    if(ranges[key]&&Number.isFinite(Number(value))){const [min,max]=ranges[key];options[key]=Math.max(min,Math.min(max,Number(value)));}
    else if(key==='textAlign'&&['left','center','right'].includes(value))options[key]=value;
    else if(key==='verticalAlign'&&['top','center','bottom'].includes(value))options[key]=value;
    else if(key==='showSection'&&typeof value==='boolean')options[key]=value;
  }
  function projAudiencePages(options=projState.audience,entries=projSetlist().map((item,itemIdx)=>({item,itemIdx}))){
    const pages=[];
    for(const entry of entries){
      const display=projDisplay(entry.item);
      const opts=entry.item.style?(display.presentation==='lyrics'?display.audience:{...display.scoreLayout,fontScale:display.fontScale}):options;
      pages.push(...projAudienceEntry(opts,entry,display.layer));
    }
    return pages;
  }
  function projAudienceEntry(options,{item,itemIdx},layer){
    if(item.t==='custom')return [projCustomPage(item,itemIdx)];
    const pages=[];
    const width=1000,height=width/projAspectRatio(),inset=width*options.margin/100;
    const fontSize=40*options.fontScale;
    const contentWidth=width-inset*2,contentHeight=height-inset*2-80;
    const lineHeight=Math.min(contentHeight,fontSize*1.35*layer.gap);
    const capacity=Math.max(1,Math.min(Math.round(options.linesPerPage),Math.floor(contentHeight/lineHeight)));
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.font=options.weight+' '+fontSize+'px "Noto Sans SC",sans-serif';
    const wrap=text=>{
      const lines=[];let rest=String(text||'').trim();
      while(rest){
        const chars=Array.from(rest);let count=0;
        while(count<chars.length&&ctx.measureText(chars.slice(0,count+1).join('')).width<=contentWidth-4)count++;
        count=Math.max(1,count);
        if(count<chars.length){
          let boundary=count;
          for(let i=count-1;i>=Math.floor(count*.55);i--)if(/[\s，,。；;！!？?、]/.test(chars[i])){boundary=i+1;break;}
          count=boundary;
        }
        lines.push(chars.slice(0,count).join('').trim());rest=chars.slice(count).join('').trim();
      }
      return lines.filter(Boolean);
    };
    [{item,itemIdx}].forEach(({item,itemIdx})=>{
      const song=item.t==='song'?projSong(item):null;
      const title=song?.title||item.title||'经文';
      const sections=song?buildLyricSections(song):[{name:item.ref||'',lines:(item.verses||[]).map(v=>[v.verse,v.primary,v.secondary].filter(Boolean).join(' '))}];
      for(const section of sections){
        const lines=section.lines.flatMap(wrap);
        for(let index=0;index<lines.length;index+=capacity){
          const slide=document.createElement('article');slide.className='proj-audience-slide';
          slide.style.cssText='box-sizing:border-box;display:flex;flex-direction:column;flex:0 0 auto;width:'+width+'px;height:'+height+'px;padding:'+inset+'px;font-family:"Noto Sans SC",sans-serif;font-size:'+fontSize+'px;font-weight:'+options.weight+';text-align:'+options.textAlign+';color:var(--proj-text,#fff);background:rgba(0,0,0,'+options.overlay+');';
          const header=document.createElement('header');header.className='proj-audience-header';
          header.style.cssText='flex:0 0 54px;display:flex;align-items:flex-start;justify-content:space-between;gap:20px;font-size:20px;line-height:1.35;text-align:left;';
          const name=document.createElement('span');name.textContent=title;name.style.flex='0 1 auto';
          const label=document.createElement('span');label.textContent=options.showSection?section.name:'';
          header.append(name,label);slide.appendChild(header);
          const body=document.createElement('div');body.className='proj-audience-body';
          const vertical={top:'flex-start',center:'center',bottom:'flex-end'}[options.verticalAlign];
          body.style.cssText='display:flex;flex:1;min-height:0;flex-direction:column;justify-content:'+vertical+';line-height:'+lineHeight+'px;';
          lines.slice(index,index+capacity).forEach(text=>{const p=document.createElement('p');p.className='proj-audience-line';p.style.cssText='margin:0;width:max-content;max-width:100%;align-self:'+({left:'flex-start',center:'center',right:'flex-end'}[options.textAlign])+';white-space:nowrap;font:inherit;line-height:inherit;';p.textContent=text;body.appendChild(p);});
          slide.appendChild(body);
          const footer=document.createElement('footer');footer.style.cssText='flex:0 0 26px;font-size:16px;line-height:26px;opacity:.55;';footer.textContent='CECP Musiclib';slide.appendChild(footer);
          pages.push({html:slide.outerHTML,refW:width,refH:height,itemIdx,songId:song?.id||'',title,scripture:!song,section:section.name});
        }
      }
    });
    return pages;
  }
  // Reflow intact vertical columns before geometry generation. Tuplets stay atomic.
  function projReflowScoreRow(row,maxWidth){
    const atoms=Array.from(row.querySelectorAll('.prev-seg'));
    if(!atoms.length)return [row];
    const units=[];let group=[],depth=0;
    for(const node of atoms){
      if(node.classList.contains('p-barslot')&&!depth&&!group.length){
        if(units.length)units[units.length-1].push(node);else group.push(node);
        continue;
      }
      if(node.hasAttribute('data-tuplet-open'))depth++;
      group.push(node);
      if(node.hasAttribute('data-tuplet-close'))depth=Math.max(0,depth-1);
      if(!depth){units.push(group);group=[];}
    }
    if(group.length)units.push(group);
    const width=nodes=>nodes.reduce((sum,node)=>{const cs=getComputedStyle(node);return sum+node.getBoundingClientRect().width+(parseFloat(cs.marginLeft)||0)+(parseFloat(cs.marginRight)||0);},0);
    const chunks=[];let current=[],used=0,lastBar=0;
    for(const unit of units){
      const w=width(unit);
      if(current.length&&used+w>maxWidth){
        const cut=lastBar||current.length;
        chunks.push(current.slice(0,cut).flat());current=current.slice(cut);
        used=current.reduce((sum,u)=>sum+width(u),0);lastBar=0;
        if(current.length&&used+w>maxWidth){chunks.push(current.flat());current=[];used=0;}
      }
      current.push(unit);used+=w;
      if(unit.some(node=>node.classList.contains('p-barslot')))lastBar=current.length;
    }
    if(current.length)chunks.push(current.flat());
    const parents=new Map(atoms.map(node=>[node,node.closest('.prev-volta')]));
    const first=new Map(),last=new Map();
    atoms.forEach(node=>{const parent=parents.get(node);if(parent){if(!first.has(parent))first.set(parent,node);last.set(parent,node);}});
    return chunks.map(nodes=>{
      const next=row.cloneNode(false);let active=null,host=null;
      nodes.forEach(node=>{
        const parent=parents.get(node);
        if(parent){
          if(active!==parent){host=parent.cloneNode(false);host.classList.remove('closed');
            if(node!==first.get(parent)){host.dataset.v='';host.classList.add('proj-volta-continuation');}
            next.appendChild(host);active=parent;
          }
          host.appendChild(node);
          if(node===last.get(parent)&&parent.classList.contains('closed'))host.classList.add('closed');
        }else{next.appendChild(node);active=null;host=null;}
      });
      return next;
    });
  }
  async function projScorePages(generation,entries=projSetlist().map((item,itemIdx)=>({item,itemIdx}))){
    await document.fonts?.ready;
    if(generation!==_projSeq)return [];
    const width=1000,height=width/projAspectRatio();
    const stage=_div('sw-lb');stage.classList.add('proj-score-measure');
    stage.style.cssText='position:fixed;left:-99999px;top:0;visibility:hidden;display:flex;flex-direction:column;align-items:flex-start;width:max-content;';
    root.appendChild(stage);
    const pages=[];
    try{
      for(const {item,itemIdx} of entries){
        const display=projDisplay(item),options=display.scoreLayout;
        const inset=width*options.margin/100,available=width-inset*2;
        const scale=(24/18)*display.fontScale,naturalWidth=available/scale;
        projApplyLayerVars(stage,display.layer);stage.style.setProperty('--proj-score-weight',String(options.weight));
        if(item.t==='custom'){pages.push(projCustomPage(item,itemIdx));continue;}
        if(item.t==='scripture'){
          pages.push(...projAudiencePages(Object.assign({},options,{fontScale:display.fontScale}),[{item,itemIdx}]));continue;
        }
        const song=projSong(item);if(!song)continue;
        const key=projCurKey(song),st=calcCapo(key,song.origKey||'C').st;
        const useFlat=FLAT_KEYS.has(parseKeyName(key).root);
        stage.replaceChildren();const rows=[];
        for(const section of song.sections||[])for(const line of section.lines||[]){
          const row=projBuildRow(line,st,useFlat,display.toggles,song.align);
          row.dataset.projSection=section.name&&section.name!==song.title?section.name:'';
          if(!row.children.length)continue;
          stage.appendChild(row);rows.push(row);
        }
        stage.getBoundingClientRect();await document.fonts?.ready;if(generation!==_projSeq)return [];
        layoutStrictChordsAll(stage);
        const wrapped=[];
        rows.forEach((row,index)=>{
          const fragments=projReflowScoreRow(row,naturalWidth);
          fragments.forEach((fragment,part)=>{fragment.dataset.projRow=index+'-'+part;stage.appendChild(fragment);wrapped.push(fragment);});
          if(!fragments.includes(row))row.remove();
        });
        layoutStrictChordsAll(stage);projNormalizeRowHeights(stage);
        wrapped.forEach(connectStrictBeams);layoutStrictArcsAll(stage);positionVoltaRails(stage);choralLayoutExtras(stage);
        const headerHeight=56,footerHeight=24,bodyHeight=height-inset*2-headerHeight-footerHeight;
        const measured=wrapped.map(row=>{
          const cs=getComputedStyle(row),w=Math.max(row.scrollWidth,row.offsetWidth,1);
          const k=Math.min(scale,available/w,bodyHeight/Math.max(row.offsetHeight,1));
          return {row,w,k,h:row.offsetHeight*k+(parseFloat(cs.marginBottom)||0)*k};
        });
        const groups=[];let batch=[],used=0;
        for(const entry of measured){
          if(batch.length&&(used+entry.h>bodyHeight||batch.length>=options.linesPerPage)){groups.push(batch);batch=[];used=0;}
          batch.push(entry);used+=entry.h;
        }
        if(batch.length)groups.push(batch);
        groups.forEach(batch=>{
          const slide=_div('proj-score-slide');
          slide.style.cssText='position:relative;box-sizing:border-box;flex:0 0 auto;width:'+width+'px;height:'+height+'px;color:var(--proj-text,#fff);background:rgba(0,0,0,'+options.overlay+');--proj-score-weight:'+options.weight+';';
          const title=_div('proj-score-title');title.dataset.projObject='title';title.dataset.projLabel='歌名';title.textContent=song.title||'';
          title.style.cssText='position:absolute;left:'+inset+'px;top:'+inset+'px;max-width:'+available+'px;font:600 26px/1.35 "Noto Sans SC",sans-serif;';slide.appendChild(title);
          const metadata=_div('proj-score-meta');metadata.dataset.projObject='key';metadata.dataset.projLabel='调号与拍号';metadata.textContent=key+'调 '+(song.timeSign||'');
          metadata.style.cssText='position:absolute;right:'+inset+'px;top:'+(inset+34)+'px;font:500 14px/1.2 "Noto Sans SC",sans-serif;';slide.appendChild(metadata);
          if(options.showSection&&batch[0]?.row.dataset.projSection){const section=_div('proj-score-section');section.dataset.projObject='section';section.dataset.projLabel='段落名称';section.textContent=batch[0].row.dataset.projSection;section.style.cssText='position:absolute;left:'+inset+'px;top:'+(inset+34)+'px;font:500 14px/1.2 "Noto Sans SC",sans-serif;';slide.appendChild(section);}
          const used=batch.reduce((sum,entry)=>sum+entry.h,0);
          let y=inset+headerHeight+(options.verticalAlign==='bottom'?bodyHeight-used:options.verticalAlign==='center'?(bodyHeight-used)/2:0);
          batch.forEach(({row,w,k,h},index)=>{
            const frame=_div('proj-score-row-frame');frame.dataset.projObject='score-'+row.dataset.projRow;frame.dataset.projLabel='简谱歌词第 '+(index+1)+' 行';
            const realWidth=w*k,x=inset+(options.textAlign==='right'?available-realWidth:options.textAlign==='center'?(available-realWidth)/2:0);
            frame.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;width:'+realWidth+'px;height:'+h+'px;';
            const inner=_div('proj-score-row-scale');inner.style.cssText='width:'+w+'px;transform:scale('+k+');transform-origin:top left;';
            inner.appendChild(row.cloneNode(true));frame.appendChild(inner);slide.appendChild(frame);y+=h;
          });
          const footer=_div('proj-score-footer');footer.textContent='CECP Musiclib';footer.style.cssText='position:absolute;left:'+inset+'px;bottom:'+inset+'px;font:400 12px/20px "Noto Sans SC",sans-serif;opacity:.5;';slide.appendChild(footer);
          pages.push({html:slide.outerHTML,refW:width,refH:height,itemIdx,songId:song.id,title:song.title||''});
        });
      }
    }finally{stage.remove();}
    return pages;
  }
  function projPreparePageLayout(page,index){
    const template=document.createElement('template');template.innerHTML=page.html;
    const slide=template.content.firstElementChild;if(!slide)return page;
    slide.querySelectorAll('.proj-audience-header span').forEach((node,i)=>{node.dataset.projObject=i?'section':'title';node.dataset.projLabel=i?'段落名称':'歌名';});
    slide.querySelectorAll('.proj-audience-line').forEach((node,i)=>{node.dataset.projObject='lyrics-'+i;node.dataset.projLabel='歌词第 '+(i+1)+' 行';});
    slide.querySelectorAll('[data-proj-object]').forEach(node=>{node.classList.add('proj-layout-object');node.style.transformOrigin='top left';});
    page.baseHtml=template.innerHTML;
    let hash=2166136261;const signature=projState.presentation+'|'+index+'|'+page.itemIdx+'|'+page.baseHtml;
    for(let i=0;i<signature.length;i++)hash=Math.imul(hash^signature.charCodeAt(i),16777619);
    const item=projState.setlist[page.itemIdx];
    page.pageKey=page.presentation+'-'+page.localIndex;
    page.layoutKey=item?.uid?'p'+item.uid+'-'+page.pageKey:'p'+(hash>>>0).toString(36);
    if(!projState.layouts[page.layoutKey]&&projState.layouts['p'+(hash>>>0).toString(36)])projState.layouts[page.layoutKey]=projState.layouts['p'+(hash>>>0).toString(36)];
    projApplyPageLayout(page);return page;
  }
  function projApplyPageLayout(page){
    const template=document.createElement('template');template.innerHTML=page.baseHtml;
    const objects=projState.layouts[page.layoutKey]||{};
    const item=projState.setlist[page.itemIdx];
    for(const extra of item?.additions?.[page.pageKey]||[])template.content.firstElementChild?.appendChild(projObjectNode(extra));
    template.content.querySelectorAll('[data-proj-object]').forEach(node=>{
      const value=objects[node.dataset.projObject];
      if(value){
        if(value.color)node.style.setProperty('--proj-text',value.color);if(value.fontWeight)node.style.setProperty('--proj-score-weight',value.fontWeight);
        node.style.transform='translate('+value.dx+'px,'+value.dy+'px) scale('+value.scale+') '+(node.dataset.projOriginalTransform||'');
        if(value.text!==undefined&&!node.classList.contains('proj-score-row-frame'))node.textContent=value.text;
        for(const key of ['color','fontSize','fontFamily','fontWeight','textAlign','width','height'])if(value[key]!==undefined)node.style[key]=['fontSize','width','height'].includes(key)?value[key]+'px':value[key];
        if(value.hidden)node.style.display='none';
      }
    });
    page.html=template.innerHTML;
  }
  async function projBuildPages(){
    const generation=_projSeq;await document.fonts?.ready;
    const pages=[];
    for(const [itemIdx,item] of projSetlist().entries()){
      if(!item.uid)item.uid=projUid();
      const display=projDisplay(item);
      const next=item.t==='custom'?[projCustomPage(item,itemIdx)]:display.presentation==='lyrics'?projAudiencePages(display.audience,[{item,itemIdx}]):await projScorePages(generation,[{item,itemIdx}]);
      if(generation!==_projSeq)return;
      next.forEach((pg,localIndex)=>pages.push(Object.assign(pg,{presentation:display.presentation,localIndex,layer:{...display.layer}})));
    }
    if(generation!==_projSeq)return;
    projState.pages=pages.map(projPreparePageLayout);
    projState.pageIdx=Math.min(projState.pageIdx,Math.max(0,projState.pages.length-1));
  }
  function projDraftPayload(){
    const pg=projState.pages[projState.pageIdx];
    const rb=projResolveBg(projItemBg(projCurrentItem()));
    return {html:pg?.html||'',refW:pg?.refW||1000,refH:pg?.refH||1000/projAspectRatio(),aspect:projState.aspect,blank:projState.blank,
      idx:projState.pageIdx,total:projState.pages.length,title:pg?.title||'',songId:pg?.songId||'',
      bgCss:rb.css,bgImage:rb.image,bgVideo:rb.video||null,textColor:projTextColorValue(),layer:{...(pg?.layer||projState.layer)},presentation:pg?.presentation||projState.presentation,clockSize:projState.clockSize};
  }
  function projPushPage(){
    // Only an explicit Take replaces the immutable live snapshot while the studio is open.
    const studio=projState.studio?.classList.contains('open');
    const payload=projState.livePayload||(studio?{...projDraftPayload(),html:'',title:'等待投放'}:projDraftPayload());
    projBusSend({t:'page',chordCss:projChordCss(),payload:{...payload,blank:projState.blank,clockSize:projState.clockSize}});
    projRenderLive();
  }
  function projTakeLive(){
    const page=projState.pages[projState.pageIdx];if(!page)return;
    projState.livePayload=JSON.parse(JSON.stringify(projDraftPayload()));projState.livePageKey=page.layoutKey;
    projPushPage();projRenderThumbs();projSyncStudioEditor();
  }
  function projRebuild(){
    clearTimeout(_projRebuildTimer);
    const anchor=projState.pages[projState.pageIdx],wanted=projState.restorePageKey||anchor?.layoutKey;
    projState.restorePageKey='';const seq=++_projSeq;
    projBuildPages().then(()=>{
      if(seq!==_projSeq)return;
      const restored=projState.pages.findIndex(page=>page.layoutKey===wanted);
      if(restored>=0)projState.pageIdx=restored;
      projRenderPager();projRenderPreview();projSyncControlButtons();projPushPage();
      if(projState.pendingItem){const i=projState.setlist.findIndex(item=>item.uid===projState.pendingItem);projState.pendingItem='';projJumpToItem(i);}
    }).catch(error=>{console.error('Projection build failed',error);showToast('投影排版失败，请调整字号后重试');});
  }
  function projNav(delta){
    const total=projState.pages.length; if(!total) return;
    const n=Math.max(0,Math.min(total-1,projState.pageIdx+delta));
    if(n===projState.pageIdx) return;
    projState.pageIdx=n; projSyncControlButtons(); projRenderPager(); projRenderPreview(); projPushPage();
  }
  function projSetButtonAvailable(ok){
    const btn=$('ml-detail-projection');
    if(!btn) return;
    btn.disabled=!ok;
    btn.classList.toggle('is-disabled',!ok);
    btn.setAttribute('aria-disabled',ok?'false':'true');
    btn.title=ok?'投影模式':'该曲目暂不支持投影';
  }
  function projSetPager(scope,pnSel,prevSel,nextSel){
    if(!scope)return;
    const total=projState.pages.length, cur=total?projState.pageIdx+1:0;
    const pn=scope.querySelector(pnSel); if(pn)pn.textContent='第 '+cur+' 页 / 共 '+(total||'—')+' 页';
    const p=scope.querySelector(prevSel), n=scope.querySelector(nextSel);
    if(p)p.disabled=projState.pageIdx<=0;
    if(n)n.disabled=projState.pageIdx>=total-1;
  }
  function projRenderPager(){
    projSetPager(projState.panel,'#ml-proj-pageno','#ml-proj-prev','#ml-proj-next');
    projSetPager(projState.studio,'#ml-ps-pageno','#ml-ps-prev','#ml-ps-next');
    projRenderThumbs();
    projHighlightCurrentItem();
  }
  function projJumpToItem(i){ // 点本堂歌单 -> 跳到这项(歌/经文)的第一页
    const idx=projState.pages.findIndex(p=>p.itemIdx===i);
    if(idx<0){const item=projState.setlist[i];if(item)projState.pendingItem=item.uid;return;}
    projState.selectedObject='';projState.pageIdx=idx;if(projState.studio)projState.studio.querySelector('.ml-cast-main').scrollTop=0; projSyncControlButtons(); projRenderPager(); projRenderPreview(); projPushPage();
  }
  function projHighlightCurrentItem(){ // 高亮"当前正在放"的那首/那段
    const st=projState.studio; if(!st) return;
    const pg=projState.pages[projState.pageIdx]; const cur=pg?pg.itemIdx:-1;
    st.querySelectorAll('.ml-ps-set-item').forEach((r,i)=>r.classList.toggle('cur',i===cur));
    st.querySelectorAll('.ml-ps-sec-head').forEach(h=>h.classList.toggle('cur',Number(h.dataset.item)===cur));
  }
  /* 把一页 HTML 注入某个盒子并缩放(预览/缩略图)。refW=统一参考宽度: 传了就按它缩放+顶左对齐,
     跟投影一致(内容少的页不会被放大); 没传则回退等比填满盒子。 */
  function projFitPageInto(box,html,refW,refH){
    if(!box)return;
    let wrap=box.querySelector('.ml-proj-preview-scale'); // 只管这层, 不 wipe 整个 box(保留背景 video 元素)
    if(!wrap){ wrap=document.createElement('div'); wrap.className='ml-proj-preview-scale'; box.appendChild(wrap); }
    wrap.innerHTML=html?('<div class="sw-lb">'+html+'</div>'):'';
    const content=wrap.firstElementChild; if(!content)return; // .sw-lb, 不收缩(flex:0 0 auto), 自然尺寸
    content.style.transform='scale(1)';
    let tries=0;
    const fit=()=>{
      const bw=box.clientWidth||0,bh=box.clientHeight||0;
      if((bw<4||bh<4)&&tries++<10){ requestAnimationFrame(fit); return; } // 框还没布局好(切比例/字号时会有一帧), 重试, 免得"时好时坏"
      const w=content.scrollWidth||1,h=content.scrollHeight||1;
      let k=(refW&&refW>0)?Math.min((bw-8)/refW,(bh-8)/(refH>0?refH:h)):Math.min((bw-8)/w,(bh-8)/h);
      if(!(k>0&&isFinite(k)))k=1;
      // 缩放内容, wrap 铺满框(inset:0)并居中 -> 顶对齐水平居中, 不溢出被裁, 不盖邻居
      content.style.transformOrigin='top center';
      content.style.transform='scale('+k+')';
      projSyncLayoutEditor(box);
    };
    requestAnimationFrame(fit);
  }
  function projRenderPreview(){
    const pg=projState.pages[projState.pageIdx];
    const curBg=projItemBg(projCurrentItem());
    const rb=projResolveBg(curBg), bgCss=projBgCssValue(curBg);
    [[projState.panel,'#ml-proj-preview'],[projState.studio,'#ml-ps-preview']].forEach(([scope,sel])=>{
      if(!scope)return; const box=scope.querySelector(sel); if(!box)return;
      box.style.paddingBottom=projAspectPad();
      if(scope===projState.studio){box.style.paddingBottom='0';box.style.aspectRatio=projState.aspect==='4:3'?'4/3':'16/9';const area=box.parentElement;box.style.maxWidth=Math.max(100,Math.min(area.clientWidth,area.clientHeight*projAspectRatio()))+'px';}          // 预览盒子按当前比例变形(4:3 更方 / 16:9 更宽)
      let vid=box.querySelector('.ml-proj-bg-vid');   // 动态视频背景
      if(rb.video){ if(!vid){ vid=document.createElement('video'); vid.className='ml-proj-bg-vid'; vid.muted=true; vid.loop=true; vid.autoplay=true; vid.setAttribute('playsinline',''); box.insertBefore(vid,box.firstChild); } if(vid.getAttribute('src')!==rb.video){ vid.src=rb.video; if(vid.play)vid.play().catch(()=>{}); } box.style.background='#000'; }
      else { if(vid)vid.remove(); box.style.background=bgCss; }
      box.style.setProperty('--proj-text',projTextColorValue());
      projApplyLayerVars(box,pg?.layer||projState.layer);   // 预览要跟离屏同字号, 否则烘进 HTML 的连音弧 px 会错位
      projFitPageInto(box,pg?pg.html:'',pg?pg.refW:0,pg?pg.refH:0);
    });
    projSyncStudioEditor();
  }
  function projToggleBlank(){
    projState.blank=!projState.blank;
    const b=projState.panel&&projState.panel.querySelector('#ml-proj-black');
    if(b){ b.textContent=projState.blank?'恢复画面':'黑屏'; b.classList.toggle('on',projState.blank); }
    projPushPage();
  }
  function projRequestFullscreen(){
    if(!(projState.projWin&&!projState.projWin.closed)){ showToast('请先进入投影'); return; }
    projLaunchMessage(true,true);
    try{ projState.projWin.focus(); }catch(_){}
  }
  /* 背景以「整首歌/每个歌单项」为单位: item.bg 覆盖, 没有则用 projState.bg 默认 */
  function projCurrentItem(){
    const pg=projState.pages[projState.pageIdx];
    if(pg&&typeof pg.itemIdx==='number') return projState.setlist[pg.itemIdx]||null;
    return null;
  }
  function projItemBg(item,page=projState.pages[projState.pageIdx]){return (page&&projState.setlist[page.itemIdx]===item&&item?.pageBackgrounds?.[page.pageKey])||item?.bg||projState.bg;}
  function projResolveBg(bg){
    bg=bg||projState.bg;
    const dataOf=()=>bg.imgKey?(projState.bgImages[bg.imgKey]||null):(bg.image||null);
    if(bg.mode==='video'){ return {css:'#000', image:null, video:dataOf()}; }
    if(bg.mode==='image'){ return {css:'#000', image:dataOf(), video:null}; }
    return {css:(PROJ_BG_PRESETS[bg.mode]&&PROJ_BG_PRESETS[bg.mode].css)||bg.css||'#000', image:null, video:null};
  }
  function projBgCssValue(bg){ const r=projResolveBg(bg); return r.image?('#000 url('+r.image+') center/cover'):r.css; }
  /* 面板 + 演示台 共用: 同步控制按钮亮灭 */
  function projSyncControlButtons(){
    const cur=projCurrentItem(),display=projDisplay(cur);
    const curBgMode=projItemBg(cur).mode;                 // 背景按钮反映"当前这首歌"的背景
    const curTc=projItemTextColor(cur).toLowerCase();     // 字体色按钮反映"当前这首歌/这段经文"
    [projState.panel,projState.studio].forEach(scope=>{
      if(!scope)return;
      scope.querySelectorAll('.ml-proj-tog').forEach(b=>{ const on=!!display.toggles[b.dataset.k]; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
      scope.querySelectorAll('.ml-proj-asp').forEach(b=>b.classList.toggle('on',b.dataset.ar===projState.aspect));
      scope.querySelectorAll('.ml-proj-bg').forEach(b=>b.classList.toggle('on',b.dataset.bg===curBgMode||(b.dataset.bg==='image'&&curBgMode==='video')));
      scope.querySelectorAll('.ml-proj-color[data-color]').forEach(b=>b.classList.toggle('on',b.dataset.color.toLowerCase()===curTc));
      const cp=scope.querySelector('#ml-ps-colorpick'); if(cp&&/^#[0-9a-f]{6}$/i.test(curTc))cp.value=curTc;
      projSyncPresentationControls(scope);
      scope.querySelectorAll('.ml-proj-layer').forEach(input=>input.value=String(display.layer[input.dataset.layer]||1));
      scope.querySelectorAll('.ml-cast-layer-number').forEach(input=>{if(input!==document.activeElement)input.value=String(Math.round((display.layer[input.dataset.layer]||1)*100));});
      const mainFont=scope.querySelector('#ml-cast-main-font');if(mainFont&&mainFont!==document.activeElement)mainFont.value=String(Math.round((display.presentation==='lyrics'?display.audience.fontScale:display.fontScale)*100));
    });
  }
  function projSetToggle(k){ if(!(k in projState.toggles))return;projRecordUndo();const style=projStyleTarget();style.toggles[k]=!style.toggles[k];projSaveSetlist(); projSyncControlButtons(); projSaveSettings(); projRebuild(); }
  function projSetAspect(ar){ projState.aspect=ar; projSyncControlButtons(); projSaveSettings(); projRebuild(); }
  function projAspectRatio(){ return projState.aspect==='4:3'?4/3:16/9; }        // 宽/高
  function projAspectPad(){ return (100/projAspectRatio())+'%'; }                 // 预览/缩略图盒子高度(4:3→75%, 16:9→56.25%)
  /* 把分层倍率写成 CSS 变量。必须在"离屏渲染/测量之前"套上去 ——
     简谱的连音弧(layoutJpArcs)是按实测 px 定位的, 字号变了得重新量, 所以离屏台/预览/缩略图/投影都要套同一份, 否则弧线错位。 */
  function projApplyLayerVars(el,L=projState.layer){
    if(!el||!el.style)return;
    el.style.setProperty('--pl-chord',String(L.chord||1));
    el.style.setProperty('--pl-gap',String(L.gap||1));
    el.style.setProperty('--pl-lyric',String(L.lyric||1));
    el.style.setProperty('--pl-n',String(L.n||1));
    el.style.setProperty('--pl-pinyin',String(L.pinyin||1));
  }
  /* 一键恢复默认显示参数: 四个开关 + 比例 + 字号 + 分层大小/行距。
     不动背景与字体色(那是每首歌各自设的, 抹掉会很意外), 也不动歌单。 */
  function projResetDefaults(){
    Object.assign(projState.toggles,PROJ_DEFAULTS.toggles);
    Object.assign(projState.layer,PROJ_DEFAULTS.layer);
    projState.aspect=PROJ_DEFAULTS.aspect;
    projState.fontScale=PROJ_DEFAULTS.fontScale;
    projState.presentation='lyrics';Object.assign(projState.audience,PROJ_AUDIENCE_DEFAULTS);
    Object.assign(projState.scoreLayout,PROJ_AUDIENCE_DEFAULTS,{fontScale:1.3});projState.clockSize=32;
    [projState.panel,projState.studio].forEach(scope=>{
      if(!scope)return;
      const f=scope.querySelector('.ml-proj-font'); if(f)f.value=String(projState.fontScale);
      scope.querySelectorAll('.ml-proj-layer').forEach(s=>{ s.value=String(projState.layer[s.dataset.layer]||1); });
    });
    projSyncControlButtons(); projSaveSettings(); projRebuild();
    showToast('已恢复默认参数（背景与字体色保留）');
  }
  function projLayerSlidersHTML(){
    return PROJ_LAYER_DEFS.map(([k,label,mn,mx])=>
      '<span class="ml-ps-fontrow"><span class="ml-ps-fontlbl">'+label+'</span>'+
      '<input aria-label="'+label+'大小" type="range" class="ml-proj-layer" data-layer="'+k+'" min="'+mn+'" max="'+mx+'" step="0.05"></span>'
    ).join('');
  }
  function projSetLayer(k,v){
    if(!(k in projState.layer))return;
    const def=PROJ_LAYER_DEFS.find(d=>d[0]===k)||[k,'',0.4,3];
    projRecordUndo();const style=projStyleTarget();style.layer[k]=Math.max(def[2],Math.min(def[3],Number(v)||1));projSaveSetlist();
    [projState.panel,projState.studio].forEach(scope=>{ if(!scope)return; const s=scope.querySelector('.ml-proj-layer[data-layer="'+k+'"]'); if(s&&s.value!=String(projState.layer[k]))s.value=String(projState.layer[k]); });
    projSaveSettings(); projQueueRebuild();
  }
  function projSetFontScale(v){
    v=Math.max(0.6,Math.min(2.6,Number(v)||1));
    projRecordUndo();const style=projStyleTarget();if(style.presentation==='lyrics')style.audience.fontScale=v;else style.fontScale=v;projSaveSetlist();
    [projState.panel,projState.studio].forEach(scope=>{ if(!scope)return; const s=scope.querySelector('.ml-proj-font'); if(s&&s.value!=String(v))s.value=String(v); });
    projSyncControlButtons();projSaveSettings();projQueueRebuild();
  }
  function projSetBg(mode,media){ // media = 图片或视频的 dataURL(mode 'image'/'video' 时)
    let bg;
    if((mode==='image'||mode==='video')&&media){ const imgKey='bg'+Date.now(); projState.bgImages[imgKey]=media; projIdbPut(imgKey,media); bg={mode,imgKey}; }
    else bg={mode};
    const item=projCurrentItem();
    if(item){const page=projState.pages[projState.pageIdx];if(page&&projState.studio?.querySelector('#ml-cast-bg-scope')?.value==='page'){item.pageBackgrounds=item.pageBackgrounds||{};item.pageBackgrounds[page.pageKey]=bg;}else{item.bg=bg;delete item.pageBackgrounds;}projSaveSetlist();}         // 改的是"当前这首歌"的背景; 第二首各自设
    else { projState.bg={mode,css:(PROJ_BG_PRESETS[mode]&&PROJ_BG_PRESETS[mode].css)||'#000',image:media||null}; projSaveSettings(); }
    projSyncControlButtons(); projRenderPreview(); projRenderThumbs(); projPushPage();
  }
  function projUpdateStatus(){
    const running=!!(projState.projWin&&!projState.projWin.closed);
    const status=running?(projState.launching?'正在连接显示器，请完成授权…':projState.projectorReady?(projState.projectorFullscreen?'放映中 · 已全屏':'窗口模式 · 点击“投影全屏”完成放映'):'正在连接放映窗口…'):'放映未开始';
    if(projState.statusEl) projState.statusEl.textContent=status;
    if(projState.enterBtn){projState.enterBtn.textContent=running?'返回放映画面':'开始放映';projState.enterBtn.disabled=!!projState.launching;}
    const cw=projState.panel&&projState.panel.querySelector('#ml-proj-closewin');
    if(cw) cw.hidden=!running;
    if(projState.studio){
      const st=projState.studio.querySelector('#ml-ps-status'); if(st) st.textContent=status;
      const en=projState.studio.querySelector('#ml-ps-enter'); if(en){en.textContent=running?'返回放映画面':'开始放映';en.disabled=!!projState.launching;}
      const scw=projState.studio.querySelector('#ml-ps-closewin'); if(scw) scw.hidden=!running;
    }
  }
  function projWatchWindow(){
    clearInterval(projState.watchTimer);
    projState.watchTimer=setInterval(()=>{
      if(projState.projWin&&projState.projWin.closed) projMarkProjectorGone();
    },1500);
  }
  function projMarkProjectorGone(){
    clearInterval(projState.watchTimer); projState.watchTimer=0;
    projState.projWin=null;
    projState.projectorReady=false;projState.projectorFullscreen=false;projState.launching=false;
    projUpdateStatus();
  }
  function projScreenKey(display){
    return [display.label||'',display.left??display.availLeft??0,display.top??display.availTop??0,display.width??display.availWidth??0,display.height??display.availHeight??0].join('|');
  }
  function projChooseScreen(details,preference){
    const displays=Array.from(details?.screens||[]);
    const chosen=preference&&preference!=='auto'?displays.find(display=>projScreenKey(display)===preference):null;
    return chosen||displays.find(display=>display!==details.currentScreen&&!display.isPrimary)||displays.find(display=>display!==details.currentScreen)||details?.currentScreen||displays[0]||null;
  }
  async function projRefreshScreens(){
    if(typeof window.getScreenDetails!=='function'){
      projState.screenMessage='当前浏览器不支持自动选屏；可把放映窗口拖到投影仪后全屏。';projSyncScreenControls();return null;
    }
    try{
      const details=await window.getScreenDetails();
      if(projState.screenDetails!==details){
        details.addEventListener?.('screenschange',()=>{
          projState.screenMessage='显示器连接已变化，已刷新可用屏幕。';
          if(projState.projWin&&!projState.projWin.closed){projPositionOutput();projLaunchMessage(false,false);}
          projSyncScreenControls();
        });
        details.addEventListener?.('currentscreenchange',()=>projSyncScreenControls());
      }
      projState.screenDetails=details;
      projState.screenMessage=details.screens.length>1?'已连接 '+details.screens.length+' 块屏幕；自动模式优先使用控制台以外的副屏。':'只检测到一块屏幕，将在独立窗口中放映。';
      projSyncScreenControls();return details;
    }catch(_){
      projState.screenDetails=null;projState.screenMessage='未获显示器访问权限；仍可打开独立放映窗口，再手动移到副屏。';projSyncScreenControls();return null;
    }
  }
  function projLaunchMessage(fullscreen=true,delegate=false){
    const win=projState.projWin;if(!win||win.closed)return;
    const display=projState.activeScreen;
    const message={__cecpProjLaunch:true,fullscreen,screen:display?{left:display.left??display.availLeft,top:display.top??display.availTop,label:display.label||''}:null};
    try{
      if(delegate&&navigator.userActivation?.isActive){win.postMessage(message,{targetOrigin:location.origin,delegate:'fullscreen'});return;}
    }catch(_){}
    try{win.postMessage(message,location.origin);}catch(_){}
  }
  function projPositionOutput(){
    const win=projState.projWin;if(!win||win.closed)return;
    const display=projChooseScreen(projState.screenDetails,projState.screenPreference);
    projState.activeScreen=display;
    if(!display)return;
    try{win.moveTo(display.availLeft??display.left??0,display.availTop??display.top??0);win.resizeTo(display.availWidth||display.width,display.availHeight||display.height);}catch(_){}
  }
  async function projEnterProjection(){
    if(projState.projWin&&!projState.projWin.closed){
      if(!projState.launching){projPositionOutput();projLaunchMessage(true,true);}
      try{projState.projWin.focus();}catch(_){}return;
    }
    const url='./projection.html?managed=1'+(projState.sessionId?'&session='+encodeURIComponent(projState.sessionId):'');
    const chrome='popup=yes,menubar=no,toolbar=no,location=no,status=no,scrollbars=no';
    const target=projChooseScreen(projState.screenDetails,projState.screenPreference)||window.screen;
    const feat=chrome+',left='+(target.availLeft??target.left??0)+',top='+(target.availTop??target.top??0)+',width='+(target.availWidth||window.innerWidth)+',height='+(target.availHeight||window.innerHeight);
    let win=null;
    // Open within the click before awaiting a permission prompt: popup activation is otherwise lost.
    try{ win=window.open(url,'cecpProjection'+(projState.sessionId?'-'+projState.sessionId:''),feat); }catch(_){}
    if(!win){ showToast('无法打开投影窗口（可能被浏览器拦截）'); return; }
    projState.projWin=win;projState.projectorReady=false;projState.projectorFullscreen=false;projState.launching=true;
    projEnsureBus(); projUpdateStatus(); projWatchWindow();
    if(!projState.screenDetails){try{window.focus?.();}catch(_){}await projRefreshScreens();}
    if(projState.projWin!==win)return;
    projState.launching=false;
    if(win.closed){projMarkProjectorGone();return;}
    projPositionOutput();projLaunchMessage(true,false);projSyncScreenControls();projUpdateStatus();
    let tries=0;
    const kick=setInterval(()=>{
      if(++tries>8||!projState.projWin||projState.projWin.closed){clearInterval(kick);return;}
      projPushPage();if(!projState.projectorFullscreen)projLaunchMessage(true,false);
    },400);
  }
  function projCloseProjector(){
    try{ projState.bus&&projState.bus.send({t:'bye',v:++projState.ver,role:'console'}); }catch(_){}
    try{ projState.projWin&&projState.projWin.close(); }catch(_){}
    projMarkProjectorGone();
  }
  function projKeydown(e){
    if(!(projState.panel&&projState.panel.classList.contains('open')))return;
    if(e.key==='F5'){e.preventDefault();if(!e.shiftKey){projState.pageIdx=0;projRenderPager();projRenderPreview();projPushPage();}projEnterProjection();return;}
    if(e.target?.closest('input,textarea,select,button,[contenteditable="true"]'))return;
    if(e.key==='ArrowLeft'){ e.preventDefault(); projNav(-1); }
    else if(e.key==='ArrowRight'){ e.preventDefault(); projNav(1); }
  }
  let _projRebuildTimer=0;
  function projQueueRebuild(){clearTimeout(_projRebuildTimer);_projRebuildTimer=setTimeout(projRebuild,80);}
  function projScreenControlsHTML(){
    return `<section class="ml-proj-display" aria-label="放映显示器"><label>放映显示器<select class="ml-proj-display-select" aria-label="选择放映显示器"><option value="auto">自动选择副屏</option></select></label><button class="ml-proj-detect" type="button">检测显示器</button><p class="ml-proj-display-note" role="status"></p></section>`;
  }
  function projSyncScreenControls(){
    const displays=Array.from(projState.screenDetails?.screens||[]).sort((a,b)=>Number(b.isPrimary)-Number(a.isPrimary)||(a.left||0)-(b.left||0)||(a.top||0)-(b.top||0));
    [projState.panel,projState.studio].forEach(scope=>{
      if(!scope)return;
      const select=scope.querySelector('.ml-proj-display-select');if(!select)return;
      const key=displays.map(projScreenKey).join(';')+';'+projState.screenPreference;
      if(select.dataset.options!==key){
        select.replaceChildren(new Option('自动选择副屏','auto'));
        displays.forEach((display,index)=>select.add(new Option('屏幕 '+(index+1)+' · '+(display.label||'显示器')+(display===projState.screenDetails.currentScreen?'（控制台所在屏）':''),projScreenKey(display))));
        select.value=displays.some(display=>projScreenKey(display)===projState.screenPreference)?projState.screenPreference:'auto';select.dataset.options=key;
      }
      const active=projState.activeScreen;
      scope.querySelector('.ml-proj-display-note').textContent=(active&&projState.projWin&&!projState.projWin.closed?'目标：'+(active.label||'已选显示器')+'。':'')+projState.screenMessage;
    });
  }
  function projBindScreenControls(scope){
    scope.querySelector('.ml-proj-detect').addEventListener('click',()=>projRefreshScreens());
    scope.querySelector('.ml-proj-display-select').addEventListener('change',event=>{
      projState.screenPreference=event.target.value;projSaveSettings();
      if(projState.projWin&&!projState.projWin.closed){projPositionOutput();projLaunchMessage(true,true);}
      projSyncScreenControls();
    });
  }
  function projInitScreenControls(){
    projSyncScreenControls();
    if(projState.screenInit)return;projState.screenInit=true;
    if(typeof window.getScreenDetails!=='function'){projRefreshScreens();return;}
    if(navigator.permissions?.query)navigator.permissions.query({name:'window-management'}).then(permission=>{
      if(permission.state==='granted')projRefreshScreens();
      permission.addEventListener?.('change',()=>{
        if(permission.state==='granted')projRefreshScreens();
        else{projState.screenDetails=null;projState.screenMessage='显示器访问未授权；点击“检测显示器”重新连接。';projSyncScreenControls();}
      });
    }).catch(()=>{});
  }
  function projLayoutControlsHTML(prefix){
    return `<section class="ml-proj-layout-tools" aria-label="画布编辑"><div class="ml-proj-layout-actions"><button id="${prefix}-layout-edit" class="ml-proj-layout-edit" aria-label="编辑布局" aria-pressed="false" type="button">${icon('grip',15)} 编辑布局</button><button id="${prefix}-layout-reset" class="ml-proj-layout-reset" type="button">恢复本页布局</button></div><label class="ml-ps-fontrow"><span class="ml-proj-layout-selection">点选预览中的内容</span><input id="${prefix}-layout-scale" class="ml-proj-layout-scale" aria-label="选中内容大小" type="range" min="0.5" max="2" step="0.05" value="1" disabled></label><p class="ml-proj-layout-help">开启后拖动歌名、歌词或谱行；方向键微调，Shift 加速。字号变化后按新排版保存。</p></section><label class="ml-ps-fontrow"><span class="ml-ps-fontlbl">时钟大小</span><input class="ml-proj-clock-size" aria-label="时钟大小" type="range" min="16" max="72" step="2" value="32"><output class="ml-proj-clock-value">32</output></label>`;
  }
  function projSyncLayoutEditor(box){
    if(!box)return;
    box.classList.toggle('is-editing',projState.editing);
    box.querySelectorAll('.proj-layout-object').forEach(node=>{
      node.classList.toggle('is-selected',projState.editing&&node.dataset.projObject===projState.selectedObject);if(node.dataset.projObject!==projState.selectedObject)node.querySelector('.ml-cast-resize')?.remove();
      if(box.closest('.ml-cast-studio')&&projState.editing&&node.dataset.projObject===projState.selectedObject&&!node.querySelector('.ml-cast-resize')){const handle=document.createElement('span');handle.className='ml-cast-resize';handle.setAttribute('aria-hidden','true');node.appendChild(handle);}
      node.tabIndex=projState.editing?0:-1;node.setAttribute('role','button');node.setAttribute('aria-label',node.dataset.projLabel||'投屏内容');
    });
    const scope=box.closest('.ml-ps-overlay,.ml-proj-overlay');if(!scope)return;
    const selected=box.querySelector('.is-selected'),page=projState.pages[projState.pageIdx];
    const button=scope.querySelector('.ml-proj-layout-edit');if(button){button.setAttribute('aria-pressed',String(projState.editing));button.classList.toggle('on',projState.editing);}
    const range=scope.querySelector('.ml-proj-layout-scale');if(range){range.disabled=!selected;range.value=String(projState.layouts[page?.layoutKey]?.[projState.selectedObject]?.scale||1);}
    const label=scope.querySelector('.ml-proj-layout-selection');if(label)label.textContent=selected?.dataset.projLabel||'点选预览中的内容';
  }
  function projLayoutGeometry(box,node,page){
    const canvas=box.querySelector('.proj-score-slide,.proj-audience-slide,.proj-custom-slide');if(!canvas)return null;
    const c=canvas.getBoundingClientRect(),r=node.getBoundingClientRect(),k=c.width/page.refW;
    const value=projState.layouts[page.layoutKey]?.[node.dataset.projObject]||{dx:0,dy:0,scale:1};
    return {value,x:(r.left-c.left)/k-value.dx,y:(r.top-c.top)/k-value.dy,w:r.width/k/value.scale,h:r.height/k/value.scale,k,width:page.refW,height:page.refH};
  }
  function projMoveLayoutObject(box,node,page,geometry,value,snap=false){
    const g=geometry,scale=Math.max(.2,Math.min(4,value.scale,g.width/g.w,g.height/g.h));
    let dx=Math.max(-g.x,Math.min(g.width-g.x-g.w*scale,value.dx));
    let dy=Math.max(-g.y,Math.min(g.height-g.y-g.h*scale,value.dy));
    const snapX=snap&&Math.abs(g.x+dx+g.w*scale/2-g.width/2)<7;
    const snapY=snap&&Math.abs(g.y+dy+g.h*scale/2-g.height/2)<7;
    if(snapX)dx=(g.width-g.w*scale)/2-g.x;if(snapY)dy=(g.height-g.h*scale)/2-g.y;
    box.classList.toggle('is-snap-x',!!snapX);box.classList.toggle('is-snap-y',!!snapY);
    const layout=projState.layouts[page.layoutKey]||(projState.layouts[page.layoutKey]={});
    layout[node.dataset.projObject]={...layout[node.dataset.projObject],dx,dy,scale};
    node.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
  }
  function projCommitLayout(page,render=true){
    projApplyPageLayout(page);projSaveSettings();projSaveSetlist();projPushPage();projRenderThumbs();
    if(render)projRenderPreview();
    projSyncStudioEditor();
  }
  function projBindLayoutControls(scope){
    if(scope.classList.contains('ml-cast-studio')){projBindCanvas(scope);return;}
    const box=scope.querySelector('.ml-proj-preview');if(!box)return;
    let drag=null,frame=0;
    scope.querySelector('.ml-proj-layout-edit')?.addEventListener('click',()=>{
      projState.editing=!projState.editing;
      [projState.panel,projState.studio].forEach(view=>projSyncLayoutEditor(view?.querySelector('.ml-proj-preview')));
    });
    scope.querySelector('.ml-proj-layout-reset')?.addEventListener('click',()=>{
      const page=projState.pages[projState.pageIdx];if(!page)return;
      delete projState.layouts[page.layoutKey];projState.selectedObject='';projCommitLayout(page);
    });
    scope.querySelector('.ml-proj-layout-scale')?.addEventListener('input',event=>{
      const page=projState.pages[projState.pageIdx],node=box.querySelector('.is-selected');if(!page||!node)return;
      const g=projLayoutGeometry(box,node,page);if(!g)return;
      projMoveLayoutObject(box,node,page,g,{...g.value,scale:Number(event.target.value)});projCommitLayout(page);
    });
    scope.querySelector('.ml-proj-clock-size')?.addEventListener('input',event=>{
      projState.clockSize=Math.max(16,Math.min(72,Number(event.target.value)||32));
      projSyncControlButtons();projSaveSettings();projPushPage();
    });
    box.addEventListener('pointerdown',event=>{
      const node=event.target.closest('.proj-layout-object'),page=projState.pages[projState.pageIdx];
      if(!projState.editing||!node||!page)return;
      const geometry=projLayoutGeometry(box,node,page);if(!geometry)return;
      event.preventDefault();event.stopPropagation();projState.selectedObject=node.dataset.projObject;
      projSyncLayoutEditor(box);node.focus({preventScroll:true});
      drag={node,page,geometry,x:event.clientX,y:event.clientY};box.setPointerCapture(event.pointerId);
    });
    box.addEventListener('pointermove',event=>{
      if(!drag)return;
      const {node,page,geometry:g,x,y}=drag;
      projMoveLayoutObject(box,node,page,g,{...g.value,dx:g.value.dx+(event.clientX-x)/g.k,dy:g.value.dy+(event.clientY-y)/g.k},true);
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(drag){projApplyPageLayout(page);projPushPage();}});
    });
    const finish=()=>{if(!drag)return;const {page,node}=drag;drag=null;box.classList.remove('is-snap-x','is-snap-y');projCommitLayout(page,false);projSyncLayoutEditor(box);node.focus({preventScroll:true});};
    box.addEventListener('pointerup',finish);box.addEventListener('pointercancel',finish);
    box.addEventListener('keydown',event=>{
      const node=event.target.closest('.proj-layout-object'),page=projState.pages[projState.pageIdx];
      if(!projState.editing||!node||!page||!event.key.startsWith('Arrow'))return;
      const g=projLayoutGeometry(box,node,page);if(!g)return;
      event.preventDefault();event.stopPropagation();const step=event.shiftKey?10:1;
      projState.selectedObject=node.dataset.projObject;
      projMoveLayoutObject(box,node,page,g,{...g.value,dx:g.value.dx+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0),dy:g.value.dy+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0)});
      projCommitLayout(page,false);projSyncLayoutEditor(box);
    });
  }
  function projPresentationControlsHTML(prefix){
    return `<section class="ml-proj-presentation" aria-label="投屏排版">
      <div class="ml-proj-presets" role="group" aria-label="投屏用途">
        <button type="button" data-proj-presentation="lyrics">${icon('lrc',16)}大字歌词</button>
        <button type="button" data-proj-presentation="score">${icon('score',16)}简谱＋歌词</button>
      </div>
      <label class="ml-ps-fontrow"><span class="ml-ps-fontlbl">字号</span><input aria-label="投屏字号" type="range" class="ml-proj-font" id="${prefix}-font" min="0.6" max="2.6" step="0.1"><output class="ml-proj-font-value"></output></label>
      <div class="ml-proj-audience-settings">
        <label>每页行数<select class="ml-proj-setting" data-setting="linesPerPage">${[1,2,3,4,6,8].map(n=>'<option value="'+n+'">最多 '+n+' 行</option>').join('')}</select></label>
        <label>水平对齐<select class="ml-proj-setting" data-setting="textAlign"><option value="left">居左</option><option value="center">居中</option><option value="right">居右</option></select></label>
        <label>垂直位置<select class="ml-proj-setting" data-setting="verticalAlign"><option value="top">靠上</option><option value="center">居中</option><option value="bottom">靠下</option></select></label>
        <label>字体粗细<select class="ml-proj-setting" data-setting="weight"><option value="400">常规</option><option value="600">适中</option><option value="700">加粗</option></select></label>
        <label>安全边距<input aria-label="安全边距" class="ml-proj-setting" data-setting="margin" type="range" min="2" max="12" step="1"></label>
        <label>背景压暗<input aria-label="背景压暗" class="ml-proj-setting" data-setting="overlay" type="range" min="0" max="0.8" step="0.05"></label>
        <label class="ml-proj-section-choice"><input class="ml-proj-setting" data-setting="showSection" type="checkbox">显示段落名称</label>
      </div>
      <p class="ml-proj-layout-hint">按段落换页；长句自动换行，放大字号后自动减少每页行数。</p>
      ${projLayoutControlsHTML(prefix)}
    </section>`;
  }
  function projSyncPresentationControls(scope){
    const display=projDisplay(projCurrentItem());
    const audience=display.presentation==='lyrics';
    scope.querySelectorAll('[data-proj-presentation]').forEach(button=>{
      const active=button.dataset.projPresentation===display.presentation;
      button.classList.toggle('on',active);button.setAttribute('aria-pressed',String(active));
    });
    const options=audience?display.audience:display.scoreLayout;
    scope.querySelectorAll('.ml-proj-audience-settings').forEach(el=>el.hidden=false);
    scope.querySelectorAll('.ml-proj-layout-hint').forEach(el=>el.textContent=audience?'按段落换页；长句自动换行，放大字号后自动减少每页行数。':'放大后按小节换行、自动分页；简谱与对应歌词一起对齐。');
    scope.querySelectorAll('.ml-proj-setting').forEach(input=>{const value=options[input.dataset.setting];if(input.type==='checkbox')input.checked=value;else input.value=String(value);});
    const font=audience?display.audience.fontScale:display.fontScale;
    scope.querySelectorAll('.ml-proj-font').forEach(input=>input.value=String(font));
    scope.querySelectorAll('.ml-proj-font-value').forEach(output=>output.textContent=Math.round(font*100)+'%');
    scope.querySelectorAll('.ml-proj-layer').forEach(input=>input.closest('.ml-ps-fontrow').hidden=audience&&input.dataset.layer!=='gap');
    scope.querySelectorAll('.ml-proj-clock-size').forEach(input=>input.value=String(projState.clockSize));
    scope.querySelectorAll('.ml-proj-clock-value').forEach(output=>output.textContent=projState.clockSize+'px');
    scope.querySelectorAll('.ml-proj-toggles').forEach(group=>{
      group.hidden=audience;
      const label=group.previousElementSibling;if(label?.classList.contains('ml-proj-sec-label'))label.hidden=audience;
    });
  }
  function projBindPresentationControls(scope){
    scope.querySelectorAll('[data-proj-presentation]').forEach(button=>button.addEventListener('click',()=>{
      projRecordUndo();const style=projStyleTarget();style.presentation=button.dataset.projPresentation;
      projSyncControlButtons();projSaveSettings();projRebuild();
    }));
    scope.querySelectorAll('.ml-proj-font').forEach(input=>input.addEventListener('input',()=>projSetFontScale(input.value)));
    scope.querySelectorAll('.ml-proj-setting').forEach(input=>input.addEventListener(input.type==='range'?'input':'change',()=>{
      projRecordUndo();const display=projStyleTarget();projSetAudienceValue(input.dataset.setting,input.type==='checkbox'?input.checked:input.value,display.presentation==='lyrics'?display.audience:display.scoreLayout);projSaveSetlist();
      projSyncControlButtons();projSaveSettings();projQueueRebuild();
    }));
    projBindLayoutControls(scope);
  }
  function projBuildPanel(){
    if(projState.panel){
      if(projState.panel.isConnected) return projState.panel;
      projState.panel=null; projState.statusEl=null; projState.pageEl=null; projState.enterBtn=null; // 被重渲染摘除则重建
    }
    const ov=document.createElement('div');
    ov.className='ml-proj-overlay';
    ov.innerHTML=`
      <div class="ml-proj-card" role="dialog" aria-label="投影控制台" aria-modal="true">
        <div class="ml-proj-head">
          <strong class="ml-proj-title">投影模式</strong>
          <button class="ml-proj-x" type="button" aria-label="关闭控制台">${icon('close',18)}</button>
        </div>
        <div class="ml-proj-song" id="ml-proj-song"></div>
        ${projScreenControlsHTML()}
        <div class="ml-proj-preview" id="ml-proj-preview"><div class="ml-proj-preview-scale"></div></div>
        ${projPresentationControlsHTML('ml-proj')}
        <div class="ml-proj-sec-label">显示内容</div>
        <div class="ml-proj-toggles" id="ml-proj-toggles"></div>
        <div class="ml-proj-sec-label">背景</div>
        <div class="ml-proj-bgs" id="ml-proj-bgs">
          <button class="ml-proj-bg" data-bg="warm" type="button">暖阳</button>
          <button class="ml-proj-bg" data-bg="night" type="button">深蓝</button>
          <button class="ml-proj-bg" data-bg="black" type="button">纯黑</button>
          <button class="ml-proj-bg" data-bg="image" type="button">上传图/视频</button>
        </div>
        <input type="file" id="ml-proj-bgfile" accept="image/*,video/mp4" hidden>
        <div class="ml-proj-row2">
          <div class="ml-proj-aspect" id="ml-proj-aspect">
            <button class="ml-proj-asp" data-ar="16:9" type="button">16:9</button>
            <button class="ml-proj-asp" data-ar="4:3" type="button">4:3</button>
          </div>
          <div class="ml-proj-pager">
            <button class="ml-proj-pg" id="ml-proj-prev" type="button" aria-label="上一页">${icon('chevronLeft',22)}</button>
            <div class="ml-proj-pageno" id="ml-proj-pageno">第 0 页 / 共 — 页</div>
            <button class="ml-proj-pg ml-proj-pg-next" id="ml-proj-next" type="button" aria-label="下一页">${icon('chevronLeft',22)}</button>
          </div>
        </div>
        <div class="ml-proj-screen2">
          <button class="ml-proj-s2" id="ml-proj-black" type="button">黑屏</button>
          <button class="ml-proj-s2" id="ml-proj-fs" type="button">投影全屏</button>
        </div>
        <div class="ml-proj-status" id="ml-proj-status">投影窗口：未开启</div>
        <div class="ml-proj-actions">
          <button class="ml-proj-enter" id="ml-proj-enter" type="button">开始放映</button>
          <button class="ml-proj-closewin" id="ml-proj-closewin" type="button" hidden>结束放映</button>
        </div>
        <div class="ml-proj-hint">允许访问显示器后，自动优先在副屏放映，主屏保留控制台。若全屏被拦截，可点“投影全屏”或在放映画面点一次。F5 从头放映，Shift+F5 从当前页开始。</div>
      </div>`;
    root.appendChild(ov); // 挂在 #music-library 内, 继承其作用域内的主题变量
    projBindPresentationControls(ov);
    projBindScreenControls(ov);
    const tg=ov.querySelector('#ml-proj-toggles');
    PROJ_TOGGLE_DEFS.forEach(([k,label])=>{
      const b=document.createElement('button');
      b.className='ml-proj-tog'+(projState.toggles[k]?' on':'');
      b.type='button'; b.dataset.k=k; b.textContent=label;
      b.setAttribute('aria-pressed',projState.toggles[k]?'true':'false');
      b.addEventListener('click',()=>projSetToggle(k));
      tg.appendChild(b);
    });
    ov.querySelectorAll('.ml-proj-asp').forEach(b=>{
      b.classList.toggle('on',b.dataset.ar===projState.aspect);
      b.addEventListener('click',()=>projSetAspect(b.dataset.ar));
    });
    ov.querySelectorAll('.ml-proj-bg').forEach(b=>{
      b.classList.toggle('on',b.dataset.bg===projState.bg.mode);
      b.addEventListener('click',()=>{
        if(b.dataset.bg==='image'){ ov.querySelector('#ml-proj-bgfile').click(); return; }
        projSetBg(b.dataset.bg);
      });
    });
    ov.querySelector('#ml-proj-bgfile').addEventListener('change',e=>{
      const f=e.target.files&&e.target.files[0]; if(!f){ return; }
      const isVid=/^video\//.test(f.type||'');
      if(f.size>(isVid?60:8)*1024*1024){ showToast(isVid?'视频太大，请选 60MB 以内':'图片太大，请选 8MB 以内'); e.target.value=''; return; }
      const rd=new FileReader();
      rd.onload=()=>projSetBg(isVid?'video':'image',String(rd.result||''));
      rd.readAsDataURL(f); e.target.value='';
    });
    ov.querySelector('.ml-proj-x').addEventListener('click',()=>projClosePanel());
    ov.addEventListener('click',e=>{ if(e.target===ov)projClosePanel(); });
    ov.querySelector('#ml-proj-prev').addEventListener('click',()=>projNav(-1));
    ov.querySelector('#ml-proj-next').addEventListener('click',()=>projNav(1));
    ov.querySelector('#ml-proj-black').addEventListener('click',()=>projToggleBlank());
    ov.querySelector('#ml-proj-fs').addEventListener('click',()=>projRequestFullscreen());
    ov.querySelector('#ml-proj-enter').addEventListener('click',()=>projEnterProjection());
    ov.querySelector('#ml-proj-closewin').addEventListener('click',()=>projCloseProjector());
    projState.panel=ov;
    projInitScreenControls();
    projState.statusEl=ov.querySelector('#ml-proj-status');
    projState.pageEl=ov.querySelector('#ml-proj-pageno');
    projState.enterBtn=ov.querySelector('#ml-proj-enter');
    return ov;
  }
  function projOpenPanel(){
    const song=songs.find(s=>s.id===_activeDetailSongId);
    if(!song) return;
    if(!hasRenderableScore(song)){ showToast('该曲目暂不支持投影'); return; }
    projLoadSettings();
    const changed=projState.songId!==song.id;
    projState.songId=song.id;
    projState.songTitle=song.title||'';
    projState.setlist=[{t:'song',id:song.id}]; // 单曲入口 = 只含这首的临时歌单(复用同一演示引擎)
    if(changed) projState.pageIdx=0;
    const ov=projBuildPanel();
    ov.querySelectorAll('.ml-proj-tog').forEach(b=>{
      const on=!!projState.toggles[b.dataset.k];
      b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
    });
    ov.querySelectorAll('.ml-proj-asp').forEach(b=>b.classList.toggle('on',b.dataset.ar===projState.aspect));
    ov.querySelectorAll('.ml-proj-bg').forEach(b=>b.classList.toggle('on',b.dataset.bg===projState.bg.mode));
    const songEl=ov.querySelector('#ml-proj-song');
    if(songEl) songEl.textContent=song.title||'';
    projUpdateStatus();
    projPreloadSetlistBgImages();     // 预载各歌单项的背景图
    projRebuild(); // 构建分页 + 刷新预览/页码 + (若在投影)推当前页
    requestAnimationFrame(()=>ov.classList.add('open'));
    document.addEventListener('keydown',projKeydown);
  }
  function projPreloadSetlistBgImages(){
    (projState.setlist||[]).forEach(it=>{
      const key=it&&it.bg&&it.bg.mode==='image'&&it.bg.imgKey;
      if(key&&!projState.bgImages[key]){
        projIdbGet(key).then(d=>{ if(d){ projState.bgImages[key]=d; projRenderPreview(); projRenderThumbs(); if(projState.projWin&&!projState.projWin.closed)projPushPage(); } });
      }
    });
  }
  function projClosePanel(){
    if(projState.panel) projState.panel.classList.remove('open');
    document.removeEventListener('keydown',projKeydown);
  }
  /* ─── App 级投影演示台(Setlist, 参考 pptlib) ─── */
  function projItemName(item){
    if(!item) return '';
    return item.t==='custom'?(item.title||'自定义页面'):item.t==='scripture' ? ('经文 · '+(item.title||'经文')) : (()=>{const s=projSong(item);return s?s.title:item.id;})();
  }
  function projRenderThumbs(){
    const box=projState.studio&&projState.studio.querySelector('#ml-ps-thumbs');
    if(!box) return;
    box.innerHTML='';
    projState._collapsed=projState._collapsed||{};
    let lastItem=-1;
    projState.pages.forEach((pg,i)=>{
      if(pg.itemIdx!==lastItem){                       // 新的一节(每首歌/每段经文 = 一个节点, 像 PowerPoint 分节)
        lastItem=pg.itemIdx;
        const collapsed=!!projState._collapsed[pg.itemIdx];
        const head=document.createElement('div');
        head.className='ml-ps-sec-head'+(collapsed?' collapsed':''); head.dataset.item=pg.itemIdx;
        head.innerHTML='<span class="ml-ps-sec-arrow">▾</span><span class="ml-ps-sec-name">'+esc(projItemName(projState.setlist[pg.itemIdx]))+'</span>';
        head.addEventListener('click',()=>{ projState._collapsed[pg.itemIdx]=!projState._collapsed[pg.itemIdx]; projRenderThumbs(); });
        box.appendChild(head);
      }
      if(projState._collapsed[pg.itemIdx]) return;     // 折叠 -> 不渲染这节的幻灯片
      const card=document.createElement('button');
      card.type='button';
      card.className='ml-ps-thumb'+(i===projState.pageIdx?' on':'')+(pg.layoutKey===projState.livePageKey?' is-live':'');card.title='单击候播，双击投放';
      card.style.paddingBottom=projAspectPad();          // 缩略图按当前比例变形
      card.innerHTML='<div class="ml-ps-thumb-box" id="ml-ps-th-'+i+'"></div><div class="ml-ps-thumb-no">'+(i+1)+'</div>';
      card.addEventListener('click',()=>{ projState.pageIdx=i; projSyncControlButtons(); projRenderPager(); projRenderPreview(); projPushPage(); });
      card.addEventListener('dblclick',()=>{projState.pageIdx=i;projTakeLive();});
      box.appendChild(card);
      const th=card.querySelector('#ml-ps-th-'+i);
      th.style.background=projBgCssValue(projItemBg(projState.setlist[pg.itemIdx],pg)); // 每张缩略图各自的歌背景
      th.style.setProperty('--proj-text',projItemTextColor(projState.setlist[pg.itemIdx])); // 各自的字体色
      projApplyLayerVars(th,pg.layer||projState.layer);    // 缩略图同样套分层倍率, 跟离屏一致
      projFitPageInto(th,pg.html,pg.refW,pg.refH);
    });
  }
  function projRenderSetlist(){
    const box=projState.studio&&projState.studio.querySelector('#ml-ps-set-list');
    if(!box) return;
    const list=projState.setlist||[];
    if(!list.length){ box.innerHTML='<div class="ml-ps-empty">从左侧诗歌库点「＋」加入歌曲</div>'; return; }
    box.innerHTML='';
    list.forEach((item,i)=>{
      const label=projItemName(item);
      const row=document.createElement('div'); row.className='ml-ps-set-item'+(item.t==='scripture'?' is-scripture':'');
      row.innerHTML='<span class="ml-ps-set-n">'+(i+1)+'</span><span class="ml-ps-set-t">'+esc(label)+'</span>'+
        '<span class="ml-ps-set-btns"><button data-a="up" '+(i===0?'disabled':'')+'>↑</button>'+
        '<button data-a="down" '+(i===list.length-1?'disabled':'')+'>↓</button>'+
        '<button data-a="copy" aria-label="复制项目">复制</button><button data-a="del" aria-label="删除项目">删除</button></span>';
      row.querySelector('[data-a="copy"]').addEventListener('click',()=>projDuplicateItem(i));
      row.querySelector('[data-a="up"]').addEventListener('click',()=>projMoveSetlist(i,-1));
      row.querySelector('[data-a="down"]').addEventListener('click',()=>projMoveSetlist(i,1));
      row.querySelector('[data-a="del"]').addEventListener('click',()=>projRemoveFromSetlist(i));
      // 单击整条 -> 跳到这项第一页(按名字快速定位); 经文双击 -> 弹出修改
      row.addEventListener('click',e=>{ if(e.target.closest('.ml-ps-set-btns'))return; projJumpToItem(i); });
      if(item.t==='scripture'){ row.title='双击修改经文'; row.addEventListener('dblclick',()=>projEditScripture(i)); }
      // 拖动改上下顺序
      row.draggable=true;
      row.addEventListener('dragstart',e=>{ projState._dragIdx=i; row.classList.add('dragging'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain',String(i)); }catch(_){} });
      row.addEventListener('dragend',()=>{ row.classList.remove('dragging'); box.querySelectorAll('.ml-ps-set-item').forEach(r=>r.classList.remove('drag-over')); });
      row.addEventListener('dragover',e=>{ e.preventDefault(); try{e.dataTransfer.dropEffect='move';}catch(_){} row.classList.add('drag-over'); });
      row.addEventListener('dragleave',()=>row.classList.remove('drag-over'));
      row.addEventListener('drop',e=>{ e.preventDefault(); row.classList.remove('drag-over'); const from=projState._dragIdx; if(typeof from==='number') projMoveSetlistTo(from,i); });
      box.appendChild(row);
    });
    projHighlightCurrentItem();
  }
  function projEditScripture(i){
    const item=projState.setlist[i]; if(!item||item.t!=='scripture')return;
    const ov=projState.studio; if(!ov)return;
    ov.querySelectorAll('.ml-ps-pop').forEach(p=>p.hidden=true);          // 打开经文浮层
    ov.querySelectorAll('.ml-ps-tb').forEach(x=>x.classList.remove('on'));
    const pop=ov.querySelector('#ml-ps-pop-bible'); if(pop)pop.hidden=false;
    const tb=ov.querySelector('.ml-ps-tb[data-pop="bible"]'); if(tb)tb.classList.add('on');
    const input=ov.querySelector('#ml-ps-bible-ref');
    input.value=item.ref||item.title||'';
    projState.editScriptureIdx=i;
    const btn=ov.querySelector('#ml-ps-bible-add'); if(btn)btn.textContent='更新经文';
    input.focus(); try{input.select();}catch(_){}
  }
  function projRenderLib(q){
    const box=projState.studio?.querySelector('#ml-ps-lib-list');if(!box)return;
    const query=String(q||'').trim().toLowerCase();
    const list=songs.filter(song=>hasRenderableScore(song)&&(!query||[song.title,song.displayArtist,song.artist].some(v=>String(v||'').toLowerCase().includes(query))||hasLyricMatch(song,query)||pinyinQueryMatch(song,query)));
    box.replaceChildren();projState.searchIndex=0;
    list.slice(0,200).forEach(song=>{
      const row=document.createElement('div');row.className='ml-ps-lib-item';
      const lines=buildLyricSections(song).flatMap(section=>section.lines);const norm=v=>String(v||'').replace(/\s/g,'').toLowerCase();
      const hit=query?lines.find(line=>norm(line).includes(norm(query))):'';
      row.innerHTML='<span class="ml-ps-lib-t">'+esc(song.title||'')+'<small>'+esc(song.displayArtist||song.artist||'')+'</small>'+(hit?'<small class="ml-cast-match">'+esc(hit)+'</small>':'')+'</span><button type="button" aria-label="加入 '+esc(song.title||'')+'">加入</button>';
      row.querySelector('button').addEventListener('click',()=>projAddToSetlist(song.id));box.appendChild(row);
    });
    if(!list.length)box.innerHTML='<p class="ml-ps-empty">没有找到歌曲，试试歌名、歌词或拼音。</p>';
    const count=projState.studio.querySelector('#ml-cast-search-count');if(count)count.textContent=list.length+' 首诗歌';
    box.firstElementChild?.classList.add('search-active');
  }
  function projNewItemBg(){ return {mode:(projState.bg&&projState.bg.mode&&projState.bg.mode!=='image')?projState.bg.mode:'warm'}; }
  function projAddToSetlist(id){
    projState.setlist=projState.setlist||[];
    projRecordUndo();const item={t:'song',id,uid:projUid(),bg:projNewItemBg()};projState.setlist.push(item);projState.pendingItem=item.uid;
    if(!projState.songId) projState.songId=id;
    projSaveSetlist(); projRenderSetlist(); projRebuild();
  }
  function projAddScripture(p){
    projState.setlist=projState.setlist||[];
    projRecordUndo();const uid=projUid();projState.pendingItem=uid;
    projState.setlist.push({t:'scripture',uid,title:p.title||p.reference||'经文',ref:p.reference||'',primary:p.primary||'CUNPSS',verses:p.verses||[],bg:projNewItemBg()});
    projSaveSetlist(); projRenderSetlist(); projRebuild();
  }
  function projRemoveFromSetlist(i){
    projRecordUndo();
    projState.setlist.splice(i,1);
    if(projState.pageIdx>0) projState.pageIdx=0;
    projSaveSetlist(); projRenderSetlist(); projRebuild();
  }
  function projMoveSetlist(i,dir){
    const j=i+dir; if(j<0||j>=projState.setlist.length)return;
    projRecordUndo();const a=projState.setlist; const t=a[i]; a[i]=a[j]; a[j]=t;
    projSaveSetlist(); projRenderSetlist(); projRebuild();
  }
  function projMoveSetlistTo(from,to){
    const a=projState.setlist; if(from<0||from>=a.length||to<0||to>=a.length||from===to)return;
    projRecordUndo();const it=a.splice(from,1)[0]; a.splice(to,0,it);
    projSaveSetlist(); projRenderSetlist(); projRebuild();
  }
  function projBgButtonsHTML(){
    return Object.keys(PROJ_BG_PRESETS).map(k=>'<button class="ml-proj-bg" data-bg="'+k+'" type="button">'+PROJ_BG_PRESETS[k].label+'</button>').join('')+
      '<button class="ml-proj-bg" data-bg="image" type="button">上传图/视频</button>';
  }
  // Projection studio: staged editing and an explicit immutable live snapshot.
  function projUid(){return 'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
  function projClone(value){return JSON.parse(JSON.stringify(value));}
  function projDisplay(item){
    const style=item?.style||{};
    return {presentation:style.presentation||projState.presentation,fontScale:style.fontScale||projState.fontScale,
      toggles:{...projState.toggles,...style.toggles},layer:{...projState.layer,...style.layer},
      audience:{...projState.audience,...style.audience},scoreLayout:{...projState.scoreLayout,...style.scoreLayout}};
  }
  function projStyleTarget(){
    const item=projCurrentItem();if(!item)return projState;
    if(!item.style)item.style=projDisplay(item);return item.style;
  }
  function projCleanObjectEdit(value){
    const result={dx:Math.max(-1500,Math.min(1500,Number(value.dx)||0)),dy:Math.max(-1500,Math.min(1500,Number(value.dy)||0)),scale:Math.max(.2,Math.min(4,Number(value.scale)||1))};
    if(typeof value.text==='string')result.text=value.text.slice(0,12000);
    if(/^#[\da-f]{6}$/i.test(value.color||''))result.color=value.color;
    for(const [key,min,max] of [['fontSize',8,240],['width',20,1000],['height',20,1000]])if(Number.isFinite(value[key]))result[key]=Math.max(min,Math.min(max,value[key]));
    if(['left','center','right'].includes(value.textAlign))result.textAlign=value.textAlign;
    if(['400','600','700'].includes(String(value.fontWeight)))result.fontWeight=String(value.fontWeight);
    if(['"Noto Sans SC",sans-serif','"Noto Serif SC",serif','"Space Mono",monospace'].includes(value.fontFamily))result.fontFamily=value.fontFamily;
    if(value.hidden)result.hidden=true;return result;
  }
  function projRecordUndo(){
    const snapshot=JSON.stringify({setlist:projState.setlist,layouts:projState.layouts,pageIdx:projState.pageIdx,templates:projState.templates||[],restorePageKey:projState.pages?.[projState.pageIdx]?.layoutKey||''});
    if(projState.undo.at(-1)!==snapshot){projState.undo.push(snapshot);if(projState.undo.length>50)projState.undo.shift();projState.redo=[];}
  }
  function projUndo(redo=false){
    const from=redo?projState.redo:projState.undo,to=redo?projState.undo:projState.redo;if(!from.length)return;
    to.push(JSON.stringify({setlist:projState.setlist,layouts:projState.layouts,pageIdx:projState.pageIdx,templates:projState.templates||[],restorePageKey:projState.pages?.[projState.pageIdx]?.layoutKey||''}));
    const value=JSON.parse(from.pop());Object.assign(projState,value);projState.selectedObject='';
    projSaveSettings();if(projState.studio){try{localStorage.setItem(PROJ_TEMPLATE_KEY,JSON.stringify(projState.templates));}catch(_){}projLoadTemplates();}projRenderSetlist();projRebuild();
  }
  function projObjectNode(object){
    const node=document.createElement('div');node.className='proj-layout-object proj-custom-object';
    node.dataset.projObject=object.id;node.dataset.projLabel=object.type==='countdown'?'倒计时':object.type==='clock'?'时钟':'文字';
    const n=(v,def,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):def));
    node.style.cssText='position:absolute;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.35;transform-origin:top left;';
    Object.assign(node.style,{left:n(object.x,60,0,980)+'px',top:n(object.y,100,0,730)+'px',width:n(object.width,880,20,1000)+'px',
      minHeight:'1.35em',fontSize:n(object.fontSize,48,8,240)+'px',fontWeight:String(object.weight||600),
      fontFamily:'"Noto Sans SC",sans-serif',color:/^#[\da-f]{6}$/i.test(object.color||'')?object.color:'#ffffff',textAlign:['left','center','right'].includes(object.align)?object.align:'center'});
    node.textContent=String(object.text||'');
    if(object.type==='countdown'){node.dataset.projCountdown=String(object.endsAt||Date.now());node.textContent=projTimerText(Number(node.dataset.projCountdown));}
    if(object.type==='clock'){node.dataset.projClock='true';node.textContent=new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});}
    return node;
  }
  function projTimerText(endsAt){const seconds=Math.max(0,Math.ceil((endsAt-Date.now())/1000));return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
  function projCustomPage(item,itemIdx){
    const source=document.createElement('template');source.innerHTML=item.sourceHtml||'';
    const slide=source.content.firstElementChild||document.createElement('article');slide.classList.add('proj-custom-slide');
    if(!item.sourceHtml)slide.style.cssText='position:relative;box-sizing:border-box;overflow:hidden;width:1000px;height:'+(1000/projAspectRatio())+'px;color:#fff;font-family:"Noto Sans SC",sans-serif;';
    slide.style.height=(1000/projAspectRatio())+'px';
    for(const object of item.objects||[])slide.appendChild(projObjectNode(object));
    return {html:slide.outerHTML,refW:1000,refH:1000/projAspectRatio(),itemIdx,title:item.title||'自定义页面',custom:true};
  }
  function projAddCustom(kind='blank'){
    projRecordUndo();const item={t:'custom',uid:projUid(),title:kind==='welcome'?'欢迎页':kind==='countdown'?'会前倒计时':'自定义页面',bg:projNewItemBg(),objects:[]};
    if(kind==='welcome')item.objects=[{id:projUid(),text:'欢迎来到我们的聚会',x:80,y:180,width:840,fontSize:60},{id:projUid(),text:'安静预备，一同敬拜',x:80,y:290,width:840,fontSize:28,color:'#c6cbd4'}];
    if(kind==='countdown')item.objects=[{id:projUid(),text:'聚会即将开始',x:80,y:100,width:840,fontSize:42},{id:projUid(),type:'countdown',endsAt:Date.now()+5*60000,x:180,y:210,width:640,fontSize:120}];
    if(kind==='blank')item.objects=[{id:projUid(),text:'双击修改标题',x:80,y:140,width:840,fontSize:64},{id:projUid(),text:'在这里写下你的内容',x:100,y:260,width:800,fontSize:36}];
    projState.setlist.push(item);projState.pendingItem=item.uid;projState.selectedObject=item.objects[0].id;projState.editing=true;
    projSaveSetlist();projRenderSetlist();projRebuild();
  }
  function projAddObject(type='text'){
    const page=projState.pages[projState.pageIdx],item=projCurrentItem();if(!page||!item){projAddCustom(type==='countdown'?'countdown':'blank');return;}
    projRecordUndo();const object={id:projUid(),type,text:'双击编辑文字',x:120,y:160,width:760,fontSize:48};
    if(type==='countdown'){const minutes=Number(projState.studio.querySelector('#ml-cast-minutes')?.value)||5;object.endsAt=Date.now()+Math.max(1,Math.min(180,minutes))*60000;object.fontSize=100;}
    if(item.t==='custom')item.objects.push(object);
    else{item.additions=item.additions||{};(item.additions[page.pageKey]||(item.additions[page.pageKey]=[])).push(object);}
    projState.selectedObject=object.id;projState.editing=true;projSaveSetlist();projRebuild();
  }
  function projDuplicateItem(index){
    const item=projState.setlist[index];if(!item)return;projRecordUndo();
    const copy=projClone(item),previous=copy.uid;copy.uid=projUid();
    for(const [key,layout] of Object.entries(projState.layouts))if(key.startsWith('p'+previous+'-'))projState.layouts[key.replace('p'+previous+'-','p'+copy.uid+'-')]=projClone(layout);
    projState.setlist.splice(index+1,0,copy);projState.pendingItem=copy.uid;projSaveSettings();projRenderSetlist();projRebuild();
  }
  function projDuplicatePage(){
    const page=projState.pages[projState.pageIdx],item=projCurrentItem();if(!page||!item)return;
    if(item.t==='custom'&&!item.sourceHtml){projDuplicateItem(page.itemIdx);return;}
    projRecordUndo();const template=document.createElement('template');template.innerHTML=page.html;
    template.content.querySelectorAll('[data-proj-object]').forEach(node=>{if(node.style.transform)node.dataset.projOriginalTransform=node.style.transform;});
    const copy={t:'custom',uid:projUid(),title:page.title+' · 页面副本',bg:projClone(projItemBg(item)),style:projClone(projDisplay(item)),textColor:projItemTextColor(item),sourceHtml:template.innerHTML,objects:[]};
    projState.setlist.splice(page.itemIdx+1,0,copy);projState.pendingItem=copy.uid;projSaveSetlist();projRenderSetlist();projRebuild();
  }
  function projSong(item){
    return item?.songOverride||songs.find(song=>song.id===item?.id)||null;
  }
  function projLineCells(line){return Array.isArray(line)?line:Array.isArray(line?.line)?line.line:[];}
  function projContentDraft(item,page){
    if(item.t==='song')return {kind:'song',uid:item.uid,draft:projClone(projSong(item))};
    const draft=projClone(item);
    if(item.t==='custom'){
      const objects=projState.layouts[page?.layoutKey]||{};
      for(const object of draft.objects||[])if(typeof objects[object.id]?.text==='string')object.text=objects[object.id].text;
      if(draft.sourceHtml){
        const source=document.createElement('template');source.innerHTML=draft.sourceHtml;
        source.content.querySelectorAll('[data-proj-object]').forEach(node=>{const text=objects[node.dataset.projObject]?.text;if(typeof text==='string'&&!node.classList.contains('proj-score-row-frame'))node.textContent=text;});
        draft.sourceHtml=source.innerHTML;
      }
    }
    return {kind:item.t,uid:item.uid,draft};
  }
  function projContentPath(target,path,value){
    if(!Array.isArray(path)||!path.length||path.some(key=>['__proto__','constructor','prototype'].includes(String(key))))return;
    let object=target;
    for(const key of path.slice(0,-1)){if(!object||typeof object!=='object'||!(key in object))return;object=object[key];}
    if(object&&typeof object==='object')object[path.at(-1)]=value;
  }
  function projApplyContentDraft(edit){
    const item=projState.setlist.find(value=>value.uid===edit?.uid);
    if(!item||item.t!==edit.kind||!edit.draft)return false;
    const previous=projClone(item),oldLayouts=projClone(projState.layouts),oldUndo=projState.undo.slice(),oldRedo=projState.redo.slice();
    projRecordUndo();
    if(item.t==='song')item.songOverride=projClone(edit.draft);
    else if(item.t==='scripture'){item.title=edit.draft.title;item.ref=edit.draft.ref;item.verses=projClone(edit.draft.verses||[]);}
    else{item.title=edit.draft.title;item.objects=projClone(edit.draft.objects||[]);item.sourceHtml=edit.draft.sourceHtml||null;}
    // Preserve geometry; content editing becomes the text source for every slide of this item.
    for(const [key,objects] of Object.entries(projState.layouts))if(key.startsWith('p'+item.uid+'-'))for(const value of Object.values(objects))delete value.text;
    if(projSaveSettings()===false){
      for(const key of Object.keys(item))delete item[key];Object.assign(item,previous);projState.layouts=oldLayouts;projState.undo=oldUndo;projState.redo=oldRedo;
      projSaveSettings();return false;
    }
    return true;
  }
  function projContentField(label,value,path,multiline=true){
    const field=document.createElement('label');field.className='ml-cast-content-field';
    const caption=document.createElement('span');caption.textContent=label;
    const input=document.createElement(multiline?'textarea':'input');
    if(multiline)input.rows=2;
    input.value=String(value??'');input.dataset.contentPath=JSON.stringify(path);input.setAttribute('aria-label',label);
    field.append(caption,input);return field;
  }
  function projOpenContentEditor(node){
    const item=projCurrentItem(),page=projState.pages[projState.pageIdx];if(!item||!page){showToast('请先选择歌曲或页面');return;}
    const edit=projContentDraft(item,page);if(!edit.draft)return;
    projState.contentEdit=edit;
    const dialog=projState.studio.querySelector('#ml-cast-content-dialog'),body=dialog.querySelector('.ml-cast-content-body');body.replaceChildren();
    dialog.querySelector('h3').textContent=item.t==='song'?'编辑歌曲内容':item.t==='scripture'?'编辑经文内容':'编辑页面内容';
    const titleLabel=item.t==='song'?'歌名':'页面名称';body.appendChild(projContentField(titleLabel,edit.draft.title,['title'],false));
    let focus=null;
    if(item.t==='song'){
      let rowIndex=0;const targetRow=node?.dataset.projObject?.match(/^score-(\d+)-/);const target=targetRow?Number(targetRow[1]):-1;
      const key=document.createElement('p');key.className='ml-cast-content-help';key.textContent='和弦按原调 '+(edit.draft.origKey||'C')+' 填写，投影会沿用当前移调。@ 保留音位空格；修改后自动重新排版。';body.appendChild(key);
      (edit.draft.sections||[]).forEach((section,sectionIndex)=>{
        const group=document.createElement('section');group.className='ml-cast-content-section';group.appendChild(projContentField('段落名称 '+(sectionIndex+1),section.name,['sections',sectionIndex,'name'],false));
        (section.lines||[]).forEach((line,lineIndex)=>{
          const cells=projLineCells(line),isArray=Array.isArray(line),current=rowIndex++;
          const row=document.createElement('fieldset');row.className='ml-cast-content-row';row.dataset.scoreRow=String(current);
          const legend=document.createElement('legend');legend.textContent='第 '+(current+1)+' 行';row.appendChild(legend);
          cells.forEach((cell,cellIndex)=>{
            if(!cell||typeof cell!=='object')return;
            const path=['sections',sectionIndex,'lines',lineIndex,...(isArray?[]:['line']),cellIndex];
            if(typeof cell.label==='string'){row.appendChild(projContentField('段落标记',cell.label,[...path,'label'],false));return;}
            const segment=document.createElement('div');segment.className='ml-cast-content-segment';
            for(const [key,label] of [['n','简谱音符'],['chord','和弦（原调）'],...songLyricKeys(cell).map((key,i)=>[key,i?'第 '+(i+1)+' 段歌词':'歌词'])]){
              const field=projContentField(label,cell[key],[...path,key]);segment.appendChild(field);
              if(current===target&&key==='lyric'&&!focus)focus=field.querySelector('textarea');
            }
            row.appendChild(segment);
          });group.appendChild(row);
        });body.appendChild(group);
      });
    }else if(item.t==='scripture'){
      body.appendChild(projContentField('经文引用',edit.draft.ref,['ref'],false));
      (edit.draft.verses||[]).forEach((verse,index)=>{
        const row=document.createElement('fieldset');row.className='ml-cast-content-row';const legend=document.createElement('legend');legend.textContent='第 '+(verse.verse||index+1)+' 节';row.appendChild(legend);
        row.appendChild(projContentField('经文 '+(index+1),verse.primary,['verses',index,'primary']));
        if(verse.secondary!==undefined)row.appendChild(projContentField('第二语言 '+(index+1),verse.secondary,['verses',index,'secondary']));body.appendChild(row);
      });
    }else{
      (edit.draft.objects||[]).forEach((object,index)=>{
        if(object.type==='clock'||object.type==='countdown')return;
        const field=projContentField('文字 '+(index+1),object.text,['objects',index,'text']);body.appendChild(field);
        if(object.id===node?.dataset.projObject)focus=field.querySelector('textarea');
      });
      if(edit.draft.sourceHtml){
        const template=document.createElement('template');template.innerHTML=edit.draft.sourceHtml;
        template.content.querySelectorAll('[data-proj-object]').forEach(source=>{
          if(source.classList.contains('proj-score-row-frame'))return;
          const field=projContentField(source.dataset.projLabel||'文字',source.textContent,[]),input=field.querySelector('textarea');
          delete input.dataset.contentPath;input.dataset.sourceObject=source.dataset.projObject;body.appendChild(field);
        });
      }
    }
    dialog.querySelector('.ml-cast-content-error').textContent='';dialog.showModal();body.scrollTop=0;
    if(focus){focus.focus({preventScroll:true});focus.closest('fieldset,label')?.scrollIntoView({block:'center'});}else body.querySelector('input,textarea')?.focus();
  }
  function projSaveContentEditor(){
    const dialog=projState.studio.querySelector('#ml-cast-content-dialog'),edit=projState.contentEdit;if(!edit)return;
    dialog.querySelectorAll('[data-content-path]').forEach(input=>projContentPath(edit.draft,JSON.parse(input.dataset.contentPath),input.value));
    if(edit.draft.sourceHtml){
      const template=document.createElement('template');template.innerHTML=edit.draft.sourceHtml;
      dialog.querySelectorAll('[data-source-object]').forEach(input=>{const node=Array.from(template.content.querySelectorAll('[data-proj-object]')).find(value=>value.dataset.projObject===input.dataset.sourceObject);if(node)node.textContent=input.value;});edit.draft.sourceHtml=template.innerHTML;
    }
    if(!String(edit.draft.title||'').trim()){dialog.querySelector('.ml-cast-content-error').textContent='请填写名称后再保存。';return;}
    if(!projApplyContentDraft(edit)){dialog.querySelector('.ml-cast-content-error').textContent='保存失败，请检查浏览器存储空间后重试。';return;}
    dialog.close();projState.selectedObject='';projRenderSetlist();projRebuild();showToast('内容已保存到本场投影，点击投放更新现场');
  }
  function projSelected(){
    const page=projState.pages[projState.pageIdx];const box=projState.studio?.querySelector('#ml-ps-preview');
    const node=Array.from(box?.querySelectorAll('[data-proj-object]')||[]).find(n=>n.dataset.projObject===projState.selectedObject);
    return {page,box,node};
  }
  function projEditSelected(key,value){
    const {page,box,node}=projSelected();if(!page||!node)return;
    projRecordUndo();const objects=projState.layouts[page.layoutKey]||(projState.layouts[page.layoutKey]={});
    const current=objects[projState.selectedObject]||{dx:0,dy:0,scale:1};if(current[key]===value)return;
    if(key==='dx'||key==='dy'||key==='scale'){
      const g=projLayoutGeometry(box,node,page);if(g)projMoveLayoutObject(box,node,page,g,{...current,[key]:Number(value)});
    }else{objects[projState.selectedObject]=projCleanObjectEdit({...current,[key]:value});}
    projCommitLayout(page);projSyncStudioEditor();
  }
  function projAlignSelected(axis){
    const {page,box,node}=projSelected();if(!node||!page)return;const g=projLayoutGeometry(box,node,page);if(!g)return;
    const v=g.value;projEditSelected(axis==='center'?'dx':'dy',axis==='center'?(g.width-g.w*v.scale)/2-g.x:(g.height-g.h*v.scale)/2-g.y);
  }
  function projSyncStudioEditor(){
    const studio=projState.studio;if(!studio)return;
    const {page,node}=projSelected();
    studio.querySelector('#ml-cast-selected').textContent=node?.dataset.projLabel||'点击画布选择内容';
    studio.querySelector('.ml-cast-position-row').classList.toggle('has-selection',!!node);
    const custom=projCurrentItem()?.t==='custom',scorePage=page?.presentation==='score'&&projCurrentItem()?.t==='song';studio.querySelector('#ml-cast-main-font').disabled=custom;studio.querySelectorAll('.ml-cast-layer-number').forEach(input=>input.disabled=custom||(!scorePage&&input.dataset.layer!=='gap'));
    studio.querySelectorAll('[data-object-prop],[data-object-align],#ml-cast-delete-object,#ml-cast-edit-text').forEach(el=>el.disabled=!node);
    const edits=projState.layouts[page?.layoutKey]?.[projState.selectedObject]||{};
    if(node){
      const cs=getComputedStyle(node);
      studio.querySelectorAll('[data-object-prop]').forEach(input=>{
        if(input===document.activeElement)return;const key=input.dataset.objectProp;
        const defaults={scale:1,dx:0,dy:0,fontSize:parseFloat(cs.fontSize)||48,width:parseFloat(cs.width)||300,fontWeight:cs.fontWeight,textAlign:cs.textAlign,fontFamily:'"Noto Sans SC",sans-serif',color:'#ffffff'};
        input.value=String(edits[key]??defaults[key]);
      });
      const score=node.classList.contains('proj-score-row-frame'),dynamic=node.hasAttribute('data-proj-countdown')||node.hasAttribute('data-proj-clock');
      studio.querySelector('#ml-cast-edit-text').disabled=dynamic;
      studio.querySelector('[data-object-prop="fontSize"]').disabled=score;
      studio.querySelector('[data-object-prop="fontFamily"]').disabled=score;studio.querySelector('[data-object-prop="width"]').disabled=score;
    }
    const name=studio.querySelector('#ml-cast-page-name');name.disabled=projCurrentItem()?.t!=='custom';if(name!==document.activeElement)name.value=projCurrentItem()?.title||page?.title||'';
    const selected=studio.querySelector('#ml-cast-object-list');
    const options=Array.from(studio.querySelectorAll('#ml-ps-preview [data-proj-object]')).filter(n=>n.style.display!=='none');
    selected.replaceChildren(new Option('选择画布内容',''),...options.map(n=>new Option((n.dataset.projLabel||'文字')+' · '+(n.textContent||'').slice(0,16),n.dataset.projObject)));
    selected.value=projState.selectedObject;
    studio.querySelector('#ml-cast-undo').disabled=!projState.undo.length;studio.querySelector('#ml-cast-redo').disabled=!projState.redo.length;
    studio.querySelector('#ml-cast-take').disabled=!page;studio.querySelector('#ml-cast-edit-content').disabled=!projCurrentItem();
    const draft=projDraftPayload(),live=projState.livePayload;const dirty=page&&(page.layoutKey!==projState.livePageKey||draft.html!==live?.html||draft.bgCss!==live?.bgCss||draft.bgImage!==live?.bgImage||draft.bgVideo!==live?.bgVideo||draft.textColor!==live?.textColor||JSON.stringify(draft.layer)!==JSON.stringify(live?.layer));
    studio.querySelector('#ml-cast-draft-state').textContent=dirty?'修改已保存 · 等待投放':'与现场同步';
    studio.querySelector('#ml-cast-selected-page').textContent=page?.title||'选择诗歌或添加页面';
    studio.querySelector('#ml-cast-live-title').textContent=projState.livePayload?.title||'尚未投放';
  }
  function projOpenTextEditor(node){
    if(!node){projOpenContentEditor();return;}
    if(node.classList.contains('proj-score-row-frame')){projOpenContentEditor(node);return;}
    if(node.dataset.projCountdown||node.dataset.projClock)return;
    projState.selectedObject=node.dataset.projObject;projSyncStudioEditor();
    const dialog=projState.studio.querySelector('#ml-cast-text-dialog'),input=dialog.querySelector('textarea');
    input.value=node.textContent;dialog.showModal();input.focus();
  }
  function projBindCanvas(scope){
    const box=scope.querySelector('#ml-ps-preview');let drag=null;
    box.addEventListener('dblclick',event=>projOpenTextEditor(event.target.closest('[data-proj-object]')));
    box.addEventListener('pointerdown',event=>{
      const node=event.target.closest('[data-proj-object]'),page=projState.pages[projState.pageIdx];if(!node||!page||event.button!==0)return;
      event.preventDefault();projState.selectedObject=node.dataset.projObject;projState.editing=true;projSyncLayoutEditor(box);projSyncStudioEditor();
      const geometry=projLayoutGeometry(box,node,page);if(!geometry)return;projRecordUndo();
      drag={page,node,g:geometry,x:event.clientX,y:event.clientY,moved:false,resize:event.target.classList.contains('ml-cast-resize')};node.focus({preventScroll:true});
    });
    box.addEventListener('pointermove',event=>{
      if(!drag)return;const {page,node,g,x,y,resize}=drag;
      if(Math.hypot(event.clientX-x,event.clientY-y)<3&&!drag.moved)return;if(!drag.moved)box.setPointerCapture(event.pointerId);drag.moved=true;
      const dx=(event.clientX-x)/g.k,dy=(event.clientY-y)/g.k;
      const value=resize?{...g.value,scale:g.value.scale+Math.max(dx/g.w,dy/g.h)}:{...g.value,dx:g.value.dx+dx,dy:g.value.dy+dy};
      projMoveLayoutObject(box,node,page,g,value,true);
    });
    const finish=()=>{if(!drag)return;const {page,moved}=drag;drag=null;box.classList.remove('is-snap-x','is-snap-y');if(moved)projCommitLayout(page);};
    box.addEventListener('pointerup',finish);box.addEventListener('pointercancel',finish);
    box.addEventListener('keydown',event=>{
      const node=event.target.closest('[data-proj-object]');if(!node)return;
      if(event.key==='Enter'){event.preventDefault();event.stopPropagation();projOpenTextEditor(node);return;}
      if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();event.stopPropagation();projEditSelected('hidden',true);return;}
      if(event.key.startsWith('Arrow')){
        event.preventDefault();event.stopPropagation();const {page}=projSelected(),value=projState.layouts[page.layoutKey]?.[projState.selectedObject]||{dx:0,dy:0};
        const horizontal=['ArrowLeft','ArrowRight'].includes(event.key),key=horizontal?'dx':'dy',sign=['ArrowLeft','ArrowUp'].includes(event.key)?-1:1;
        projEditSelected(key,value[key]+sign*(event.shiftKey?10:1));
      }
    });
  }
  function projRenderLive(){
    const box=projState.studio?.querySelector('#ml-cast-live');if(!box)return;
    const p=projState.livePayload;
    box.style.background=p?(p.bgImage?'#000 url('+p.bgImage+') center/cover':p.bgCss||'#000'):'#000';
    box.style.setProperty('--proj-text',p?.textColor||'#fff');projApplyLayerVars(box,p?.layer||projState.layer);
    box.classList.toggle('is-blank',projState.blank);box.style.aspectRatio=p?.aspect==='4:3'?'4/3':'16/9';
    const key=JSON.stringify(p);if(box.dataset.rendered!==key){box.dataset.rendered=key;projFitPageInto(box,p?.html||'',p?.refW||1000,p?.refH||562.5);}
  }
  function projLiveNav(delta){
    const index=projState.pages.findIndex(page=>page.layoutKey===projState.livePageKey);
    if(index<0){showToast('现场页面已从流程中移除，请选择候播页后投放');return;}
    projState.pageIdx=Math.max(0,Math.min(projState.pages.length-1,index+delta));projRenderPager();projRenderPreview();projTakeLive();
  }
  const PROJ_TEMPLATE_KEY='cecp:musiclib:projection:templates:v2';
  function projLoadTemplates(){
    try{const value=JSON.parse(localStorage.getItem(PROJ_TEMPLATE_KEY)||'[]');projState.templates=Array.isArray(value)?value:[];}catch(_){projState.templates=[];}
    const select=projState.studio?.querySelector('#ml-cast-template');if(select)select.replaceChildren(new Option('选择保存的模板',''),...projState.templates.map(t=>new Option(t.name,t.id)));
  }
  function projSaveTemplate(){
    const item=projCurrentItem();if(!item){showToast('请先添加诗歌或页面');return;}
    const name=projState.studio.querySelector('#ml-cast-template-name').value.trim();if(!name){showToast('请填写模板名称');return;}
    const entries={};for(const [key,value] of Object.entries(projState.layouts))if(key.startsWith('p'+item.uid+'-'))entries[key.slice(('p'+item.uid+'-').length)]=projClone(value);
    if(item.t!=='custom')for(const edits of Object.values(entries))for(const value of Object.values(edits))delete value.text;
    const template={id:projUid(),name,style:projClone(projDisplay(item)),bg:projClone(projItemBg(item)),textColor:projItemTextColor(item),layouts:entries,sourceHtml:item.t==='custom'?item.sourceHtml||null:null,objects:item.t==='custom'?projClone(item.objects):null};
    projRecordUndo();projState.templates.push(template);try{localStorage.setItem(PROJ_TEMPLATE_KEY,JSON.stringify(projState.templates));projLoadTemplates();showToast('模板已保存');}catch(_){projState.templates.pop();showToast('存储空间不足，模板未保存');}
  }
  function projApplyTemplate(){
    const id=projState.studio.querySelector('#ml-cast-template').value,template=projState.templates.find(t=>t.id===id),item=projCurrentItem();if(!template||!item)return;
    projRecordUndo();item.style=projClone(template.style);item.bg=projClone(template.bg);item.textColor=template.textColor;
    if(item.t==='custom'&&template.objects){item.objects=projClone(template.objects);item.sourceHtml=template.sourceHtml||null;}
    for(const [key,value] of Object.entries(template.layouts||{})){const layoutKey='p'+item.uid+'-'+key,previous=projState.layouts[layoutKey]||{};for(const [id,edit] of Object.entries(value))previous[id]={...previous[id],...projClone(edit)};projState.layouts[layoutKey]=previous;}
    projSaveSettings();projRebuild();showToast('模板已应用，点击投放后更新现场');
  }
  function projApplyObjectScope(){
    const {page}=projSelected(),item=projCurrentItem(),scope=projState.studio.querySelector('#ml-cast-apply-scope').value;
    if(!page||!item||scope==='page')return;
    const source=projState.layouts[page.layoutKey]?.[projState.selectedObject];if(!source)return;
    projRecordUndo();const kind=id=>id.startsWith('lyrics-')?'lyrics':id.startsWith('score-')?'score':id;
    for(const target of projState.pages.filter(p=>p.itemIdx===page.itemIdx)){
      const t=document.createElement('template');t.innerHTML=target.html;
      t.content.querySelectorAll('[data-proj-object]').forEach(node=>{
        if(kind(node.dataset.projObject)!==kind(projState.selectedObject))return;
        const {text,hidden,...style}=source;const objects=projState.layouts[target.layoutKey]||(projState.layouts[target.layoutKey]={});
        objects[node.dataset.projObject]={...objects[node.dataset.projObject],...style};
      });projApplyPageLayout(target);
    }
    projSaveSettings();projRenderPreview();projRenderThumbs();showToast('样式已应用到整项；文字内容保持各页独立');
  }
  function projBuildStudio(){
    if(projState.studio?.isConnected)return projState.studio;
    const ov=document.createElement('div');ov.className='ml-ps-overlay ml-cast-studio';
    ov.innerHTML=`<div class="ml-ps" role="dialog" aria-modal="true" aria-label="投影编排台">
      <header class="ml-ps-head"><div class="ml-cast-brand"><strong>投影编排台</strong><span>CECP Music Library</span></div>
        <nav class="ml-ps-toolbar" aria-label="添加与页面操作">
          <button class="ml-ps-tb on" data-pop="song" type="button">诗歌库</button><button class="ml-ps-tb" data-pop="bible" type="button">圣经</button>
          <button id="ml-cast-new" type="button">添加页面</button><button id="ml-cast-edit-content" class="ml-cast-content-button" type="button">编辑内容</button><button id="ml-cast-welcome" type="button">欢迎页</button><button id="ml-cast-copy-page" type="button">复制页面</button>
          <button class="ml-ps-tb" data-pop="template" type="button">模板库</button></nav>
        <div class="ml-ps-head-actions"><button id="ml-cast-undo" type="button">撤销</button><button id="ml-cast-redo" type="button">重做</button>
          <button class="ml-ps-x" id="ml-ps-x" type="button" aria-label="退出投影编排台">${icon('close',20)}</button></div></header>
      <div class="ml-cast-ribbon" aria-label="顶部编辑工具栏">
        <div class="ml-cast-ribbon-row"><span id="ml-cast-selected">点击画布选择内容</span>
          <button id="ml-cast-add-text" type="button">添加文字</button><button id="ml-cast-edit-text" type="button">编辑选中内容</button>
          <label>字体<select data-object-prop="fontFamily" aria-label="选中内容字体"><option value='"Noto Sans SC",sans-serif'>黑体</option><option value='"Noto Serif SC",serif'>宋体</option><option value='"Space Mono",monospace'>等宽</option></select></label>
          <label>字号<input data-object-prop="fontSize" aria-label="选中内容字号" type="number" min="8" max="240" value="48"></label>
          <label>缩放<input data-object-prop="scale" aria-label="选中内容缩放" type="number" min="0.2" max="4" step="0.05" value="1"></label>
          <label>颜色<input data-object-prop="color" aria-label="选中内容颜色" type="color" value="#ffffff"></label>
          <label>字重<select data-object-prop="fontWeight" aria-label="选中内容字重"><option value="400">常规</option><option value="600">适中</option><option value="700">加粗</option></select></label>
          <label>对齐<select data-object-prop="textAlign" aria-label="选中内容文字对齐"><option value="left">左对齐</option><option value="center">居中</option><option value="right">右对齐</option></select></label>
          <button id="ml-cast-delete-object" type="button">删除内容</button><button id="ml-cast-reset-page" type="button">恢复本页</button>
        </div>
        <div class="ml-cast-ribbon-row ml-cast-score-row"><label>全曲字号 <input id="ml-cast-main-font" type="number" aria-label="整项字号百分比" min="60" max="260" step="5" value="100">%</label>${PROJ_LAYER_DEFS.map(([key,label,min,max])=>'<label>'+label+' <input class="ml-cast-layer-number" data-layer="'+key+'" aria-label="'+label+'大小百分比" type="number" min="'+Math.round(min*100)+'" max="'+Math.round(max*100)+'" step="5" value="100">%</label>').join('')}<span>独立调整 · 自动重新分页</span></div>
        <div class="ml-cast-ribbon-row ml-cast-position-row">
          <label>水平位移<input data-object-prop="dx" aria-label="水平位移" type="number" step="1"></label><label>垂直位移<input data-object-prop="dy" aria-label="垂直位移" type="number" step="1"></label>
          <label>文字框宽<input data-object-prop="width" aria-label="文字框宽度" type="number" min="20" max="1000"></label>
          <button data-object-align="center" type="button">水平居中</button><button data-object-align="middle" type="button">垂直居中</button>
          <select id="ml-cast-apply-scope" aria-label="样式应用范围"><option value="page">当前页</option><option value="item">整首歌 / 整项</option></select><button id="ml-cast-apply-style" type="button">应用选中样式</button>
          <button class="ml-ps-tb" data-pop="components" type="button">页面与组件</button><button class="ml-ps-tb" data-pop="screen" type="button">显示器</button><button id="ml-cast-focus" type="button">放大画布</button><button class="ml-ps-tb" data-pop="bg" type="button">页面背景</button><button class="ml-ps-tb" data-pop="color" type="button">整项文字色</button>
          <details class="ml-cast-advanced"><summary>简谱 / 歌词大小与排版</summary><div class="ml-cast-advanced-panel">${projPresentationControlsHTML('ml-ps')}<div id="ml-ps-toggles" class="ml-proj-toggles"></div><div id="ml-ps-aspect"><button class="ml-proj-asp" data-ar="16:9" type="button">16:9</button><button class="ml-proj-asp" data-ar="4:3" type="button">4:3</button></div><button id="ml-ps-reset" type="button">恢复整项排版</button></div></details>
        </div>
      </div>
      <div class="ml-ps-pop" id="ml-ps-pop-components" hidden><h3>页面与组件</h3><div class="ml-cast-pagebar"><input id="ml-cast-page-name" aria-label="自定义页面名称" placeholder="页面名称"><select id="ml-cast-object-list" aria-label="选择页面内容"></select><button id="ml-cast-new-countdown" type="button">倒计时页面</button><label>分钟<input id="ml-cast-minutes" aria-label="倒计时分钟" type="number" min="1" max="180" value="5"></label><button id="ml-cast-timer" type="button">插入倒计时</button><button id="ml-cast-clock" type="button">插入时钟</button></div></div>
      <div class="ml-ps-pop" id="ml-ps-pop-bible" hidden><h3>添加经文</h3><div class="ml-ps-bible"><input id="ml-ps-bible-ref" class="ml-ps-search" placeholder="经文 如 诗篇 23:1-6"><button id="ml-ps-bible-add" type="button">加经文</button></div><p>使用现有圣经服务，添加后在候播画布调整。</p></div>
      <div class="ml-ps-pop" id="ml-ps-pop-bg" hidden><h3>页面背景</h3><label>应用范围 <select id="ml-cast-bg-scope"><option value="item">整首歌 / 整项</option><option value="page">当前页</option></select></label><div id="ml-ps-bgs" class="ml-proj-bgs">${projBgButtonsHTML()}</div><input id="ml-ps-bgfile" type="file" accept="image/*,video/mp4" hidden><p>背景应用到当前整项；点击投放后更新现场。</p></div>
      <div class="ml-ps-pop" id="ml-ps-pop-screen" hidden><h3>放映显示器</h3>${projScreenControlsHTML()}</div>
      <div class="ml-ps-pop" id="ml-ps-pop-color" hidden><h3>整项文字颜色</h3><div class="ml-proj-colors">${projColorButtonsHTML()}<input type="color" id="ml-ps-colorpick" aria-label="整项文字颜色" value="#ffffff"></div></div>
      <div class="ml-ps-pop" id="ml-ps-pop-template" hidden><h3>显示模板</h3><input id="ml-cast-template-name" placeholder="模板名称，如：主日敬拜简谱"><button id="ml-cast-save-template" type="button">保存当前版式</button><select id="ml-cast-template" aria-label="显示模板"></select><button id="ml-cast-apply-template" type="button">应用到当前整项</button><button id="ml-cast-delete-template" type="button">删除所选模板</button></div>
      <div class="ml-cast-workspace">
        <aside class="ml-cast-library" id="ml-ps-pop-song"><div class="ml-cast-pane-title"><strong>诗歌库</strong><span id="ml-cast-search-count"></span></div><input id="ml-ps-search" class="ml-ps-search" placeholder="搜索歌名、歌词、作者或拼音" aria-label="搜索投影诗歌"><small class="ml-cast-keyhint">上下键选择 · 回车加入</small><div class="ml-ps-lib-list" id="ml-ps-lib-list"></div></aside>
        <aside class="ml-cast-flow"><div class="ml-cast-pane-title"><strong>本场流程</strong><button id="ml-cast-new-small" type="button" aria-label="新增页面">新增</button></div><div id="ml-ps-set-list" class="ml-ps-set-list"></div><div class="ml-cast-pane-title"><strong>页面</strong><span>单击候播 · 双击投放</span></div><div id="ml-ps-thumbs" class="ml-ps-thumbs"></div></aside>
        <main class="ml-cast-main"><div class="ml-cast-stage-title"><span class="ml-cast-draft-tag">候播</span><strong id="ml-cast-selected-page"></strong><span id="ml-cast-draft-state"></span></div>
          <div class="ml-cast-canvas-area"><div class="ml-proj-preview" id="ml-ps-preview"></div></div>

          <div class="ml-cast-stage-footer"><div class="ml-ps-pager"><button id="ml-ps-prev" class="ml-proj-pg" type="button" aria-label="候播上一页">${icon('chevronLeft',20)}</button><span id="ml-ps-pageno"></span><button id="ml-ps-next" class="ml-proj-pg" type="button" aria-label="候播下一页">${icon('chevronRight',20)}</button></div><span>双击文字编辑 · 拖动定位 · 方向键微调</span><button id="ml-cast-take" type="button">投放当前页 <kbd>Enter</kbd></button></div>
          <section class="ml-cast-output-strip"><div class="ml-cast-live-monitor"><div class="ml-cast-live-label">现场输出 <span id="ml-cast-live-title">尚未投放</span></div><div id="ml-cast-live" class="ml-cast-live"></div></div><div class="ml-cast-output-controls"><div class="ml-cast-output-buttons"><button id="ml-cast-live-prev" type="button">现场上一页</button><button id="ml-cast-live-next" type="button">现场下一页</button><button id="ml-ps-black" type="button">黑屏 / 恢复</button><button id="ml-ps-fs" type="button">投影全屏</button></div><div class="ml-cast-connection"><span id="ml-ps-status" class="ml-ps-status">放映未开始</span><button id="ml-ps-enter" class="ml-ps-enter" type="button">打开投影窗口</button><button id="ml-ps-closewin" class="ml-ps-closewin" type="button" hidden>结束放映</button></div></div></section>
        </main>
      </div>
      <dialog id="ml-cast-content-dialog"><form><header><h3>编辑内容</h3><button type="button" class="ml-cast-content-cancel" aria-label="关闭内容编辑器">关闭</button></header><p class="ml-cast-content-note">修改保存在本场投影，保存后可继续预览，点击「投放」才更新现场。</p><div class="ml-cast-content-body"></div><p class="ml-cast-content-error" role="alert"></p><footer><button type="button" class="ml-cast-content-cancel">取消</button><button id="ml-cast-content-save" type="submit">保存本场内容</button></footer></form></dialog>
      <dialog id="ml-cast-text-dialog"><form method="dialog"><h3>编辑文字</h3><textarea aria-label="页面文字内容" rows="6"></textarea><p>内容仅修改当前页。换行会保留。</p><div><button value="cancel">取消</button><button id="ml-cast-text-save" value="save">保存文字</button></div></form></dialog>
    </div>`;
    root.appendChild(ov);projState.studio=ov;
    const bind=(id,fn)=>ov.querySelector('#'+id).addEventListener('click',fn);
    ov.querySelectorAll('.ml-ps-tb').forEach(button=>button.addEventListener('click',()=>{
      if(button.dataset.pop==='song'){ov.classList.toggle('library-hidden');projRenderPreview();return;}
      const pop=ov.querySelector('#ml-ps-pop-'+button.dataset.pop),wasOpen=pop&&!pop.hidden;
      ov.querySelectorAll('.ml-ps-pop').forEach(p=>p.hidden=true);if(pop)pop.hidden=wasOpen;
      pop?.querySelector('input:not([type=file]):not([type=color])')?.focus();
    }));
    ov.addEventListener('click',event=>{if(!event.target.closest('.ml-ps-pop,.ml-ps-tb'))ov.querySelectorAll('.ml-ps-pop').forEach(pop=>pop.hidden=true);});
    bind('ml-cast-focus',()=>{ov.classList.toggle('focus-canvas');ov.querySelector('#ml-cast-focus').textContent=ov.classList.contains('focus-canvas')?'显示现场预览':'放大画布';requestAnimationFrame(()=>{projRenderPreview();const live=ov.querySelector('#ml-cast-live');delete live.dataset.rendered;projRenderLive();});});
    bind('ml-cast-new',()=>projAddCustom());bind('ml-cast-new-small',()=>projAddCustom());bind('ml-cast-welcome',()=>projAddCustom('welcome'));bind('ml-cast-new-countdown',()=>projAddCustom('countdown'));
    bind('ml-cast-add-text',()=>projAddObject());bind('ml-cast-timer',()=>projAddObject('countdown'));bind('ml-cast-clock',()=>projAddObject('clock'));
    bind('ml-cast-edit-content',()=>projOpenContentEditor());
    const contentDialog=ov.querySelector('#ml-cast-content-dialog');contentDialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();projSaveContentEditor();});
    contentDialog.querySelectorAll('.ml-cast-content-cancel').forEach(button=>button.addEventListener('click',()=>contentDialog.close()));
    ov.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('keydown',event=>event.stopPropagation()));
    bind('ml-cast-copy-page',projDuplicatePage);bind('ml-cast-undo',()=>projUndo());bind('ml-cast-redo',()=>projUndo(true));
    bind('ml-cast-reset-page',()=>{const {page}=projSelected();if(!page)return;projRecordUndo();delete projState.layouts[page.layoutKey];projCommitLayout(page);});
    bind('ml-cast-edit-text',()=>projOpenTextEditor(projSelected().node));bind('ml-cast-delete-object',()=>projEditSelected('hidden',true));
    ov.querySelectorAll('[data-object-prop]').forEach(input=>{
      const apply=()=>{const key=input.dataset.objectProp;if(input.type==='number'&&input.value==='')return;projEditSelected(key,['dx','dy','scale','fontSize','width'].includes(key)?Number(input.value):input.value);};
      input.addEventListener(input.tagName==='SELECT'?'change':'input',apply);
    });
    ov.querySelectorAll('[data-object-align]').forEach(button=>button.addEventListener('click',()=>projAlignSelected(button.dataset.objectAlign)));
    bind('ml-cast-delete-template',()=>{const id=ov.querySelector('#ml-cast-template').value;if(!id)return;projRecordUndo();projState.templates=projState.templates.filter(template=>template.id!==id);try{localStorage.setItem(PROJ_TEMPLATE_KEY,JSON.stringify(projState.templates));projLoadTemplates();showToast('模板已删除，可撤销');}catch(_){showToast('模板删除未能保存');}});
    bind('ml-cast-apply-style',projApplyObjectScope);bind('ml-cast-save-template',projSaveTemplate);bind('ml-cast-apply-template',projApplyTemplate);
    const dialog=ov.querySelector('#ml-cast-text-dialog');dialog.addEventListener('close',()=>{if(dialog.returnValue==='save')projEditSelected('text',dialog.querySelector('textarea').value);});
    ov.querySelector('#ml-cast-object-list').addEventListener('change',event=>{projState.selectedObject=event.target.value;projSyncLayoutEditor(ov.querySelector('#ml-ps-preview'));projSyncStudioEditor();});
    ov.querySelector('#ml-cast-page-name').addEventListener('change',event=>{const item=projCurrentItem();if(item?.t==='custom'){projRecordUndo();item.title=event.target.value.trim()||'自定义页面';projSaveSetlist();projRenderSetlist();projRebuild();}});
    const tg=ov.querySelector('#ml-ps-toggles');PROJ_TOGGLE_DEFS.forEach(([key,label])=>{const button=document.createElement('button');button.type='button';button.className='ml-proj-tog';button.dataset.k=key;button.textContent=label;button.addEventListener('click',()=>projSetToggle(key));tg.appendChild(button);});
    ov.querySelectorAll('.ml-proj-asp').forEach(button=>button.addEventListener('click',()=>projSetAspect(button.dataset.ar)));
    ov.querySelectorAll('.ml-proj-bg').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.bg==='image'){ov.querySelector('#ml-ps-bgfile').click();return;}projRecordUndo();projSetBg(button.dataset.bg);}));
    ov.querySelector('#ml-ps-bgfile').addEventListener('change',event=>{
      const file=event.target.files?.[0];if(!file)return;const video=file.type.startsWith('video/');if(file.size>(video?60:8)*1024*1024){showToast('文件过大，图片限 8MB，视频限 60MB');event.target.value='';return;}
      const reader=new FileReader();reader.onload=()=>{projRecordUndo();projSetBg(video?'video':'image',String(reader.result||''));};reader.readAsDataURL(file);event.target.value='';
    });
    ov.querySelectorAll('.ml-proj-color[data-color]').forEach(button=>button.addEventListener('click',()=>{projRecordUndo();projSetTextColor(button.dataset.color);}));
    ov.querySelector('#ml-ps-colorpick').addEventListener('input',event=>{projRecordUndo();projSetTextColor(event.target.value);});
    bind('ml-ps-prev',()=>projNav(-1));bind('ml-ps-next',()=>projNav(1));bind('ml-cast-take',projTakeLive);
    bind('ml-cast-live-prev',()=>projLiveNav(-1));bind('ml-cast-live-next',()=>projLiveNav(1));bind('ml-ps-black',projToggleBlank);bind('ml-ps-fs',projRequestFullscreen);
    projBindPresentationControls(ov);projBindScreenControls(ov);
    ov.querySelectorAll('.ml-proj-layer').forEach(input=>input.addEventListener('input',()=>projSetLayer(input.dataset.layer,input.value)));
    ov.querySelector('#ml-cast-main-font').addEventListener('input',event=>{if(event.target.value)projSetFontScale(Number(event.target.value)/100);});
    ov.querySelectorAll('.ml-cast-layer-number').forEach(input=>input.addEventListener('input',()=>{if(input.value)projSetLayer(input.dataset.layer,Number(input.value)/100);}));
    bind('ml-ps-reset',()=>{projRecordUndo();const item=projCurrentItem();if(item)delete item.style;projSaveSetlist();projSyncControlButtons();projRebuild();});
    bind('ml-ps-enter',()=>{if(!projState.livePayload)projTakeLive();projEnterProjection();});bind('ml-ps-closewin',projCloseProjector);bind('ml-ps-x',projCloseStudio);
    const search=ov.querySelector('#ml-ps-search');search.addEventListener('input',()=>projRenderLib(search.value));search.addEventListener('focus',ensurePinyinPro);
    search.addEventListener('keydown',event=>{
      const rows=Array.from(ov.querySelectorAll('#ml-ps-lib-list .ml-ps-lib-item'));if(!rows.length)return;
      if(['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();projState.searchIndex=Math.max(0,Math.min(rows.length-1,(projState.searchIndex||0)+(event.key==='ArrowUp'?-1:1)));rows.forEach((row,i)=>row.classList.toggle('search-active',i===projState.searchIndex));rows[projState.searchIndex].scrollIntoView({block:'nearest'});}
      if(event.key==='Enter'){event.preventDefault();rows[projState.searchIndex||0].querySelector('button').click();}
    });
    const ref=ov.querySelector('#ml-ps-bible-ref');bind('ml-ps-bible-add',()=>projAddScriptureFromInput(ref));ref.addEventListener('keydown',event=>{if(event.key==='Enter')projAddScriptureFromInput(ref);});
    if(!projState.componentTimer)projState.componentTimer=setInterval(()=>{if(!ov.classList.contains('open'))return;ov.querySelectorAll('[data-proj-countdown]').forEach(node=>{const text=projTimerText(Number(node.dataset.projCountdown));if(node.firstChild?.nodeType===3)node.firstChild.nodeValue=text;});ov.querySelectorAll('[data-proj-clock]').forEach(node=>{const text=new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});if(node.firstChild?.nodeType===3)node.firstChild.nodeValue=text;});},500);
    projInitScreenControls();return ov;
  }
  const PROJ_COLOR_PRESETS=[['#ffffff','白'],['#ffe08a','金'],['#ffd0d0','粉'],['#cfe8ff','蓝'],['#1a1a1a','黑']];
  function projColorButtonsHTML(){
    return PROJ_COLOR_PRESETS.map(c=>'<button class="ml-proj-color" data-color="'+c[0]+'" style="--sw:'+c[0]+'" title="'+c[1]+'" type="button"></button>').join('');
  }
  /* 字体色以「每个歌单项」为单位: item.textColor 覆盖, 没有则用 projState.textColor 默认(白) —— 跟背景 item.bg 同理 */
  function projItemTextColor(item){ return (item&&item.textColor)?item.textColor:(projState.textColor||'#ffffff'); }
  function projTextColorValue(){ return projItemTextColor(projCurrentItem()); } // "当前这首歌/这段经文"的字体色
  function projSetTextColor(color){
    color=String(color||'#ffffff');
    const item=projCurrentItem();
    if(item){ item.textColor=color; projSaveSetlist(); }   // 改的是"当前这首歌/这段经文", 每项各自设
    else { projState.textColor=color; projSaveSettings(); } // 空歌单时改全局默认
    projSyncControlButtons(); projRenderPreview(); projRenderThumbs(); projPushPage();
  }
  function projAddScriptureFromInput(input){
    const ref=(input.value||'').trim(); if(!ref)return;
    if(!window.CECPBibleService){ showToast('经文服务未加载'); return; }
    const btn=projState.studio&&projState.studio.querySelector('#ml-ps-bible-add');
    const editIdx=projState.editScriptureIdx;
    if(btn){ btn.disabled=true; btn.textContent='查询中…'; }
    window.CECPBibleService.fetchPassage(ref,'CUNPSS')
      .then(p=>{
        const it=(typeof editIdx==='number')&&projState.setlist[editIdx];
        if(it&&it.t==='scripture'){                    // 更新现有经文项(保留其背景等)
          it.title=p.title||p.reference||'经文'; it.ref=p.reference||ref; it.primary=p.primary||'CUNPSS'; it.verses=p.verses||[];
          projState.editScriptureIdx=null;
          projSaveSetlist(); projRenderSetlist(); projRebuild();
        }else{ projAddScripture(p); }
        input.value='';
      })
      .catch(err=>{ showToast(String((err&&err.message)||err||'经文查询失败')); })
      .then(()=>{ if(btn){ btn.disabled=false; btn.textContent=(typeof projState.editScriptureIdx==='number')?'更新经文':'加经文'; } });
  }
  function projOpenStudio(){
    projLoadSettings();
    projState.setlist=projLoadSetlist(); // 恢复上次的本堂歌单(覆盖单曲入口的临时歌单)
    projState.pageIdx=0;projState.editing=true;projState.selectedObject='';
    const ov=projBuildStudio();projLoadTemplates();
    projPreloadSetlistBgImages();      // 预载各歌单项的背景图
    projSyncControlButtons();
    projSaveSetlist();projSyncPresentationControls(ov);
    projInitScreenControls();
    ov.querySelectorAll('.ml-proj-layer').forEach(s=>{ s.value=String(projState.layer[s.dataset.layer]||1); });
    const tc=projTextColorValue();
    ov.querySelectorAll('.ml-proj-color[data-color]').forEach(b=>b.classList.toggle('on',b.dataset.color.toLowerCase()===tc.toLowerCase()));
    const cp=ov.querySelector('#ml-ps-colorpick'); if(cp)cp.value=/^#[0-9a-f]{6}$/i.test(tc)?tc:'#ffffff';
    projRenderLib('');
    projRenderSetlist();
    projUpdateStatus();
    projRebuild();
    document.body.classList.add('ml-proj-studio-lock'); // 背景页锁死, 只滚演示台内部
    requestAnimationFrame(()=>ov.classList.add('open'));
    document.addEventListener('keydown',projStudioKeydown);
  }
  function projCloseStudio(){
    if(projState.studio) projState.studio.classList.remove('open');
    document.body.classList.remove('ml-proj-studio-lock');
    document.removeEventListener('keydown',projStudioKeydown);
  }
  /* 旋转/改窗口大小后, 预览与缩略图的缩放是按旧框算的 -> 重配一次(防抖), 否则内容被裁 */
  let _projRzT=0;
  window.addEventListener('resize',()=>{
    if(!(projState.studio&&projState.studio.classList.contains('open')))return;
    clearTimeout(_projRzT);
    _projRzT=setTimeout(()=>{ projRenderPreview(); projRenderThumbs();const live=projState.studio?.querySelector('#ml-cast-live');if(live)delete live.dataset.rendered;projRenderLive(); },180);
  });
  function projStudioKeydown(e){
    if(!(projState.studio&&projState.studio.classList.contains('open')))return;
    if(e.key==='F5'){e.preventDefault();if(!e.shiftKey){projState.pageIdx=0;projRenderPager();projRenderPreview();}projTakeLive();projEnterProjection();return;}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target?.closest('input,textarea,[contenteditable]')){e.preventDefault();projUndo(e.shiftKey);return;}
    if(e.key==='Escape'&&projState.projWin&&!projState.projWin.closed){e.preventDefault();projCloseProjector();return;}
    const tag=(e.target&&e.target.tagName)||'';
    if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||tag==='BUTTON'||e.target?.isContentEditable)return;
    if(e.key==='Enter'){e.preventDefault();projTakeLive();}
    else if(e.key==='PageDown'){e.preventDefault();projLiveNav(1);}
    else if(e.key==='PageUp'){e.preventDefault();projLiveNav(-1);}
    else if(e.key==='ArrowLeft'){ e.preventDefault(); projNav(-1); }
    else if(e.key==='ArrowRight'||e.key===' '){ e.preventDefault(); projNav(1); }
    else if(e.key==='Escape'){ projCloseStudio(); }
    else if(e.key.toLowerCase&&e.key.toLowerCase()==='b'){ projToggleBlank(); }
  }
  /* ═══════════ CECP-PROJECTION v1 END ═══════════ */

  function attachPullToRefresh(){
    const indicator=$('ml-pull-refresh');
    const label=$('ml-pull-refresh-text');
    if(!indicator||!label) return;
    let startY=0,pull=0,tracking=false,ready=false;
    const maxPull=104,threshold=72;
    function isBlockedTarget(target){
      if(_pullRefreshing) return true;
      if(detail?.classList.contains('open')) return true;
      if($('ml-notice-modal')?.classList.contains('open')) return true;
      if($('ml-lightbox')?.classList.contains('open')) return true;
      if($('ml-player-view')?.classList.contains('is-open')) return true;
      if(target.closest('input,textarea,select,button,a,[contenteditable="true"],#ml-nowbar,#ml-miniplayer')) return true;
      return false;
    }
    function reset(){
      tracking=false; ready=false; pull=0;
      indicator.classList.remove('ready','pulling');
      indicator.style.transform='';
      label.textContent='下拉刷新';
    }
    function finish(text){
      label.textContent=text;
      setTimeout(()=>{
        _pullRefreshing=false;
        indicator.classList.remove('refreshing');
        reset();
      },650);
    }
    async function refresh(){
      _pullRefreshing=true;
      indicator.classList.remove('ready','pulling');
      indicator.classList.add('refreshing');
      indicator.style.transform='translate(-50%,18px)';
      label.textContent='正在刷新';
      try{
        if(navigator.serviceWorker?.getRegistration){
          const reg=await navigator.serviceWorker.getRegistration();
          await reg?.update?.();
        }
        await loadSongs({refresh:true});
        finish('已刷新');
      }catch(_){
        finish('刷新失败');
        showToast('刷新失败，请稍后重试');
      }
    }
    root.addEventListener('touchstart',e=>{
      if(isBlockedTarget(e.target)) return;
      if(mlScroller().scrollTop>2) return;
      const t=e.touches&&e.touches[0];
      if(!t) return;
      startY=t.clientY; pull=0; tracking=true; ready=false;
    },{passive:true});
    root.addEventListener('touchmove',e=>{
      if(!tracking) return;
      const t=e.touches&&e.touches[0];
      if(!t) return;
      const dy=t.clientY-startY;
      if(dy<=0){ reset(); return; }
      if(mlScroller().scrollTop>2){ reset(); return; }
      pull=Math.min(maxPull,dy*0.46);
      ready=pull>=threshold;
      indicator.classList.add('pulling');
      indicator.classList.toggle('ready',ready);
      indicator.style.transform=`translate(-50%,${Math.max(0,pull-46)}px)`;
      label.textContent=ready?'松开刷新':'下拉刷新';
      if(pull>8) e.preventDefault();
    },{passive:false});
    const end=()=>{
      if(!tracking) return;
      if(ready) refresh();
      else reset();
    };
    root.addEventListener('touchend',end,{passive:true});
    root.addEventListener('touchcancel',reset,{passive:true});
  }

  async function copyText(text, msg){
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        await navigator.clipboard.writeText(text);
      }else{
        const ta=document.createElement('textarea');
        ta.value=text;
        ta.setAttribute('readonly','');
        ta.style.cssText='position:fixed;left:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(msg||'已复制');
    }catch(_){
      showToast('复制失败，请手动复制');
    }
  }

  function openNoticeModal(){
    $('ml-notice-modal')?.classList.add('open');
    document.body.style.overflow='hidden';
  }
  function closeNoticeModal(){
    $('ml-notice-modal')?.classList.remove('open');
    document.body.style.overflow='';
  }

  $('ml-contact').addEventListener('click',()=>copyText(WECHAT,'微信号已复制'));
  $('ml-notice')?.addEventListener('click',openNoticeModal);
  $('ml-detail-notice')?.addEventListener('click',openNoticeModal);
  $('ml-copy-wechat')?.addEventListener('click',()=>copyText(WECHAT,'微信号已复制'));
  $('ml-open-ins')?.addEventListener('click',()=>window.open('https://www.instagram.com/_yuen0129/','_blank','noopener'));
  $('ml-open-church-ins')?.addEventListener('click',()=>window.open('https://www.instagram.com/cecp.it_youth/','_blank','noopener'));
  $('ml-notice-close')?.addEventListener('click',closeNoticeModal);
  $('ml-notice-modal')?.addEventListener('click',e=>{ if(e.target===e.currentTarget) closeNoticeModal(); });

  let _lightboxImages=[],_lightboxIndex=0,_lightboxZoom=false;
  $('ml-lightbox').addEventListener('click',e=>{
    if(e.target===e.currentTarget||(e.target.closest&&e.target.closest('#ml-lightbox-close'))) $('ml-lightbox').classList.remove('open');
  });
  $('ml-lightbox-img').addEventListener('click',e=>e.stopPropagation());
  $('ml-lightbox-img').addEventListener('dblclick',()=>{
    _lightboxZoom=!_lightboxZoom;
    $('ml-lightbox').classList.toggle('is-zoomed',_lightboxZoom);
  });
  $('ml-lightbox-prev')?.addEventListener('click',e=>{ e.stopPropagation(); showLightboxImage(_lightboxIndex-1); });
  $('ml-lightbox-next')?.addEventListener('click',e=>{ e.stopPropagation(); showLightboxImage(_lightboxIndex+1); });
  $('ml-lightbox-reset')?.addEventListener('click',e=>{ e.stopPropagation(); _lightboxZoom=false; $('ml-lightbox').classList.remove('is-zoomed'); });

  function showLightboxImage(index){
    if(!_lightboxImages.length) return;
    _lightboxIndex=(index+_lightboxImages.length)%_lightboxImages.length;
    const src=_lightboxImages[_lightboxIndex];
    const img=$('ml-lightbox-img');
    img.src=src;
    img.alt='原始图片谱 '+(_lightboxIndex+1);
    $('ml-lightbox-count').textContent=(_lightboxIndex+1)+' / '+_lightboxImages.length;
    $('ml-lightbox-open').href=src;
    $('ml-lightbox-prev').hidden=_lightboxImages.length<=1;
    $('ml-lightbox-next').hidden=_lightboxImages.length<=1;
  }

  function openLightbox(src,list){
    const imgs=(Array.isArray(list)&&list.length?list:[src]).filter(Boolean);
    const idx=Math.max(0,imgs.indexOf(src));
    // 统一用 CECP-SCORE-ZOOM 图片查看器(捏合/平移/翻页/点退出), 跟移调谱放大同款体验
    if(window.CecpZoom&&window.CecpZoom.openImage){ window.CecpZoom.openImage(imgs,idx); return; }
    _lightboxImages=imgs; _lightboxIndex=idx; _lightboxZoom=false;   // 兜底: 旧 lightbox
    $('ml-lightbox').classList.remove('is-zoomed');
    showLightboxImage(_lightboxIndex);
    $('ml-lightbox').classList.add('open');
  }

  function getSongIdFromUrl(){
    try{
      const u=new URL(location.href);
      return u.searchParams.get('song')||'';
    }catch(_){
      return '';
    }
  }

  function buildSongUrl(songId){
    try{
      const u=new URL(location.href);
      if(songId) u.searchParams.set('song', songId);
      else u.searchParams.delete('song');
      return u.toString();
    }catch(_){
      return location.href;
    }
  }

  /* 分享专用的**干净**链接。
     buildSongUrl 是拿 location.href 加参数的 —— 浏览状态(view/album/artist/filter/q/
     tone/speed/era)全都会被带上，在筛选状态下分享出去是一长串没人看得懂的东西。
     这里只保留两样：入口门禁 key（丢了对方会被踢回 cecp.it）和 song。
     ⚠️ key 必须留，别为了更短把它删掉。 */
  function buildShareUrl(songId){
    try{
      const src=new URL(location.href);
      /* 短链形式 /s/<songId>：index.html 里的门禁会把它换算回 ?key=&song=。
         比带查询串短一截（41 vs 57 字符），发到微信群里是一行干净地址。
         id 只允许 [A-Za-z0-9_-]（歌库 id 本来就是拼音），出现别的字符就退回长形式，
         免得拼出一个 /s/ 打不开的链接。 */
      if(songId && /^[A-Za-z0-9_-]+$/.test(songId)){
        return src.origin+'/s/'+songId+'/';
      }
      const u=new URL(src.origin+src.pathname);
      const key=src.searchParams.get('key');
      if(key) u.searchParams.set('key',key);
      if(songId) u.searchParams.set('song',songId);
      return u.toString();
    }catch(_){ return buildSongUrl(songId); }
  }

  function setSongUrl(songId, replaceOnly=true){
    try{
      const nextUrl=buildSongUrl(songId);
      const nextState=Object.assign({}, history.state||{}, {
        __mlSongId: songId||'',
        __mlDetail: !!songId
      });
      (replaceOnly?history.replaceState:history.pushState).call(history, nextState, '', nextUrl);
    }catch(_){ }
  }

  function shareSong(song){
    if(_storyController){ _storyController.open(song); return; }
    const urlText=buildShareUrl(song.id);
    const title=song.title||'诗歌';
    /* 复制出去的应该是「歌名 + 链接」，光一条 URL 贴到群里没人知道是哪首。
       原生分享面板本来就会显示 title，所以那条路径不用重复拼。 */
    const artist=song.artist||song.source||'';
    const shareText=artist?`《${title}》 · ${artist}`:`《${title}》`;
    if(navigator.share){
      navigator.share({ title, text:shareText, url:urlText }).then(()=>{
        showToast('分享成功');
      }).catch(()=>{
        copyText(shareText+'\n'+urlText,'已复制歌名和链接');
      });
    }else{
      copyText(shareText+'\n'+urlText,'已复制歌名和链接');
    }
  }

  function safeFileName(name){
    return String(name||'song')
      .trim()
      .replace(/[\\/:*?"<>|]+/g,'-')
      .replace(/\s+/g,'_')
      .replace(/\.+$/,'')
      .slice(0,80) || 'song';
  }

  function esc(s){
    return String(s==null?'':s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }

  let _h2cPromise=null;
  function loadHtml2Canvas(){
    if(window.html2canvas) return Promise.resolve(window.html2canvas);
    if(_h2cPromise) return _h2cPromise;
    _h2cPromise=new Promise((resolve,reject)=>{
      const inject=(src,next)=>{
        const s=document.createElement('script');
        s.src=src;
        s.async=true;
        s.onload=()=>{
          if(window.html2canvas) resolve(window.html2canvas);
          else if(next) inject(next,null);
          else reject(new Error('html2canvas unavailable'));
        };
        s.onerror=()=>{
          s.remove();
          if(next) inject(next,null);
          else reject(new Error('html2canvas load failed'));
        };
        document.head.appendChild(s);
      };
      inject(
        'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
        'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
      );
    });
    return _h2cPromise;
  }

  function canvasToPngBlob(canvas){
    return new Promise((resolve,reject)=>{
      if(canvas.toBlob){
        canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('png conversion failed')),'image/png');
      }else{
        try{
          const dataUrl=canvas.toDataURL('image/png');
          const bin=atob(dataUrl.split(',')[1]||'');
          const arr=new Uint8Array(bin.length);
          for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
          resolve(new Blob([arr],{type:'image/png'}));
        }catch(err){ reject(err); }
      }
    });
  }

  function parseRgba(str){
    const m=String(str||'').match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if(!m) return null;
    return {r:+m[1],g:+m[2],b:+m[3],a:(m[4]===undefined?1:+m[4])};
  }

  function resolveExportBackground(node,preferred){
    if(preferred) return preferred;
    let cur=node;
    while(cur&&cur.nodeType===1){
      const c=getComputedStyle(cur).backgroundColor;
      const p=parseRgba(c);
      if(p&&p.a>0.98) return c;
      cur=cur.parentElement;
    }
    const bodyBg=getComputedStyle(document.body||document.documentElement).backgroundColor;
    const bp=parseRgba(bodyBg);
    if(bp&&bp.a>0.2) return bodyBg;
    return '#ffffff';
  }

  const H2C_FONT_METRICS_FIX_CSS=
    'img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"]{display:inline!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;box-sizing:content-box!important;}'+
    'body>div:has(>img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"]){display:block!important;position:static!important;border:0!important;line-height:normal!important;letter-spacing:normal!important;}'+
    'body>div:has(>img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"])>span{display:inline!important;position:static!important;border:0!important;line-height:normal!important;vertical-align:baseline!important;}';
  async function withHtml2CanvasHostFix(work){
    const host=document.head||document.documentElement;
    const fixStyle=document.createElement('style');
    fixStyle.setAttribute('data-cecp-h2c-fix','1');
    fixStyle.textContent=H2C_FONT_METRICS_FIX_CSS;
    if(host) host.appendChild(fixStyle);
    try{ return await work(); }
    finally{ if(fixStyle.parentNode) fixStyle.parentNode.removeChild(fixStyle); }
  }

  function nodeToPngBlobByHtml2Canvas(node,bgColor,opts){
    return loadHtml2Canvas()
      .then(html2canvas=>{
        const dpr=Math.max(1,window.devicePixelRatio||1);
        const scale=(opts&&isFinite(opts.scale)&&opts.scale>0)?opts.scale:Math.min(2,dpr);
        return withHtml2CanvasHostFix(()=>html2canvas(node,{
          backgroundColor:bgColor||'#ffffff',
          scale,
          foreignObjectRendering:false,
          useCORS:true,
          logging:false
        }));
      })
      .then(canvasToPngBlob);
  }

  function cloneWithComputedStyle(node){
    const cloned=node.cloneNode(true);
    const sync=(src,dst)=>{
      if(!src||!dst) return;
      if(src.nodeType===1&&dst.nodeType===1){
        const cs=getComputedStyle(src);
        for(let i=0;i<cs.length;i++){
          const prop=cs[i];
          dst.style.setProperty(prop,cs.getPropertyValue(prop),cs.getPropertyPriority(prop));
        }
      }
      const sKids=src.childNodes||[];
      const dKids=dst.childNodes||[];
      for(let k=0;k<sKids.length;k++){
        if(dKids[k]) sync(sKids[k],dKids[k]);
      }
    };
    sync(node,cloned);
    return cloned;
  }

  function nodeToPngBlob(node,bgColor){
    return new Promise((resolve,reject)=>{
      if(!node){ reject(new Error('empty node')); return; }
      const rect=node.getBoundingClientRect();
      const width=Math.max(1,Math.ceil(rect.width));
      const height=Math.max(1,Math.ceil(rect.height));
      const snap=cloneWithComputedStyle(node);
      snap.style.width=width+'px';
      snap.style.maxWidth='none';
      const html=new XMLSerializer().serializeToString(snap);
      const bg=bgColor||'transparent';
      const foreign=[
        `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;background:${bg};">`,
        html,
        '</div>'
      ].join('');
      const svg=[
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
        `<foreignObject width="100%" height="100%">${foreign}</foreignObject>`,
        '</svg>'
      ].join('');
      const svgBlob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
      const svgUrl=URL.createObjectURL(svgBlob);
      const img=new Image();
      img.onload=()=>{
        URL.revokeObjectURL(svgUrl);
        const maxSide=4096;
        let scale=Math.min(2,maxSide/width,maxSide/height);
        if(!isFinite(scale)||scale<=0) scale=1;
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(width*scale));
        canvas.height=Math.max(1,Math.round(height*scale));
        const ctx=canvas.getContext('2d');
        if(!ctx){ reject(new Error('canvas unavailable')); return; }
        if(bg!=='transparent'){ ctx.fillStyle=bg; ctx.fillRect(0,0,canvas.width,canvas.height); }
        ctx.setTransform(scale,0,0,scale,0,0);
        ctx.drawImage(img,0,0,width,height);
        canvasToPngBlob(canvas).then(resolve).catch(reject);
      };
      img.onerror=()=>{
        URL.revokeObjectURL(svgUrl);
        reject(new Error('svg render failed'));
      };
      img.src=svgUrl;
    });
  }

  function nodeToPngBlobByTextFallback(node,bgColor){
    return new Promise((resolve,reject)=>{
      try{
        const entries=[];
        const secs=node.querySelectorAll('.sw-lsec');
        secs.forEach(sec=>{
          let secName=(sec.querySelector('.sw-lsec-name')||{}).textContent||'';
          secName=secName.replace(/\s+/g,' ').trim();
          if(secName) entries.push({type:'sec',text:`[${secName}]`});
          sec.querySelectorAll('.sw-lrow').forEach(row=>{
            let chordLine='';
            let jianpuLine='';
            let lyricLine='';
            row.querySelectorAll('.prev-seg').forEach(seg=>{
              const chord=((seg.querySelector('.p-chord')||{}).textContent||'').replace(/\u00a0/g,' ');
              const jianpu=((seg.querySelector('.p-n')||{}).textContent||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
              const lyric=((seg.querySelector('.p-lyric')||{}).textContent||'').replace(/\u00a0/g,' ');
              chordLine+=(chord||' ')+'  ';
              jianpuLine+=(jianpu||' ')+'  ';
              lyricLine+=(lyric||' ')+'  ';
            });
            if(chordLine.trim()) entries.push({type:'chord',text:chordLine.trimEnd()});
            if(jianpuLine.trim()) entries.push({type:'jianpu',text:jianpuLine.trimEnd()});
            if(lyricLine.trim()) entries.push({type:'lyric',text:lyricLine.trimEnd()});
          });
          entries.push({type:'gap',text:''});
        });
        if(!entries.length) entries.push({type:'sec',text:'[Transpose]'});

        const toLuma=color=>{
          const c=String(color||'').trim().toLowerCase();
          let r=255,g=255,b=255,m=null;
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
            const parts=m[1].split(',');
            if(parts.length>=3){
              r=parseFloat(parts[0])||0;
              g=parseFloat(parts[1])||0;
              b=parseFloat(parts[2])||0;
            }
          }
          return 0.2126*r+0.7152*g+0.0722*b;
        };
        const isDarkBg=toLuma(bgColor||'#ffffff')<140;

        const fontFor=type=>{
          if(type==='sec') return '700 18px "Noto Serif SC","PingFang SC",serif';
          if(type==='jianpu') return '700 18px "Space Mono","DM Mono",monospace';
          if(type==='lyric') return '500 19px "Noto Serif SC","PingFang SC",serif';
          return '700 14px "Space Mono","DM Mono",monospace';
        };
        const lhFor=type=>{
          if(type==='sec') return 30;
          if(type==='jianpu') return 26;
          if(type==='lyric') return 28;
          if(type==='gap') return 14;
          return 24;
        };
        const colorFor=type=>{
          if(type==='sec') return isDarkBg ? '#a6b3cf' : '#8a5a3b';
          if(type==='lyric'||type==='jianpu') return isDarkBg ? '#e5e7eb' : '#2d2a26';
          return isDarkBg ? '#f59e0b' : '#c2410c';
        };

        const pad=26;
        const measure=document.createElement('canvas').getContext('2d');
        let maxW=0,totalH=pad*2;
        entries.forEach(e=>{
          measure.font=fontFor(e.type);
          const w=measure.measureText(e.text||' ').width;
          if(w>maxW) maxW=w;
          totalH+=lhFor(e.type);
        });

        const canvas=document.createElement('canvas');
        canvas.width=Math.max(720,Math.ceil(maxW+pad*2));
        canvas.height=Math.max(480,Math.ceil(totalH));
        const ctx=canvas.getContext('2d');
        if(!ctx){ reject(new Error('canvas unavailable')); return; }
        ctx.fillStyle=bgColor||'#ffffff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        let y=pad;
        entries.forEach(e=>{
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
    return nodeToPngBlobByHtml2Canvas(node,bgColor,opts).catch(primaryErr=>{
      try{ console.warn('[musiclib] html2canvas export failed, fallback to svg',primaryErr); }catch(_){}
      return nodeToPngBlob(node,bgColor).catch(secondErr=>{
        try{ console.warn('[musiclib] svg export failed, fallback to text canvas',secondErr); }catch(_){}
        return nodeToPngBlobByTextFallback(node,bgColor);
      });
    });
  }

  function saveBlobAs(blob,filename){
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),800);
  }

  function drawExportEndingRails(canvas,page){
    const context=canvas.getContext('2d'),paper=page.getBoundingClientRect(),outputScale=canvas.width/paper.width;
    page.querySelectorAll('.prev-volta,.jp-volta').forEach(house=>{
      const box=house.getBoundingClientRect(),scale=scoreHeightScale(house)*outputScale;
      const rail=getComputedStyle(house,'::before'),label=getComputedStyle(house,'::after');
      const left=(box.left-paper.left)*outputScale+(parseFloat(rail.left)||0)*scale;
      const right=(box.right-paper.left)*outputScale-(parseFloat(rail.right)||0)*scale;
      const top=(box.top-paper.top)*outputScale+(parseFloat(rail.top)||0)*scale;
      const weight=(parseFloat(rail.borderTopWidth)||1.5)*scale,height=(parseFloat(rail.height)||10)*scale;
      const closed=house.classList.contains('closed')||house.classList.contains('v-close');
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

  function songCreditLines(song){
    const lyricist=String(song.lyricist||'').trim(),composer=String(song.composer||'').trim();
    if(lyricist&&lyricist===composer)return ['词曲：'+lyricist];
    return [lyricist?'作词：'+lyricist:'',composer?'作曲：'+composer:''].filter(Boolean);
  }
  function exportTextLines(ctx,text,width){
    const lines=[];let line='';
    for(const character of String(text||'')){
      if(character==='\n'||ctx.measureText(line+character).width>width){if(line)lines.push(line);line=character==='\n'?'':character;}
      else line+=character;
    }
    if(line)lines.push(line);
    return lines;
  }
  function computeA4HeaderMetrics(song,titleFallback,isOriginalImage,measureCtx,opts){
    return scorePageComputeHeaderMetrics(song,titleFallback,isOriginalImage,measureCtx,opts);
  }
  function waitFontsForExport(timeoutMs=4000){
    const fonts=document.fonts;
    if(!fonts) return Promise.resolve();
    const loads=[];
    if(typeof fonts.load==='function'){
      ['700 58px "Noto Serif SC"','500 30px "Noto Sans SC"','500 24px "Noto Sans SC"','400 24px "Noto Sans SC"','700 18px "Space Mono"','500 18px "Noto Serif SC"'].forEach(f=>{
        try{ loads.push(fonts.load(f).catch(()=>{})); }catch(_){}
      });
    }
    const ready=Promise.all([Promise.resolve(fonts.ready).catch(()=>{}),Promise.all(loads)]);
    return Promise.race([ready,new Promise(resolve=>setTimeout(resolve,timeoutMs))]);
  }
  function ensureExportImgLoaded(img,timeoutMs=12000){
    if(!img) return Promise.reject(new Error('image missing'));
    try{ img.loading='eager'; }catch(_){}
    const done=()=>{
      if(img.naturalWidth>0){
        return typeof img.decode==='function'?img.decode().catch(()=>{}):Promise.resolve();
      }
      return Promise.reject(new Error('original score image unavailable'));
    };
    if(img.complete) return done();
    return new Promise((resolve,reject)=>{
      let settled=false;
      const finish=fn=>{
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        img.removeEventListener('load',onLoad);
        img.removeEventListener('error',onErr);
        fn();
      };
      const onLoad=()=>finish(()=>done().then(resolve,reject));
      const onErr=()=>finish(()=>reject(new Error('original score image load failed')));
      const timer=setTimeout(()=>finish(()=>{
        if(img.complete&&img.naturalWidth>0) done().then(resolve,reject);
        else reject(new Error('original score image timeout'));
      }),timeoutMs);
      img.addEventListener('load',onLoad,{once:true});
      img.addEventListener('error',onErr,{once:true});
    });
  }
  function isolateCloneForCapture(_document,clonedPage,rect,livePage){
    const resetProps=[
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
    let child=clonedPage;
    let cur=clonedPage.parentElement;
    while(cur&&cur.nodeType===1){
      if(cur!==_document.documentElement){
        Array.from(cur.children).forEach(sib=>{
          if(sib!==child&&sib.style) sib.style.setProperty('display','none','important');
        });
      }
      if(cur.style){
        resetProps.forEach(([p,v])=>cur.style.setProperty(p,v,'important'));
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
    clonedPage.querySelectorAll('.sw-lb').forEach(lb=>{
      lb.style.setProperty('opacity','1','important');
      lb.style.setProperty('visibility','visible','important');
      lb.style.setProperty('transition','none','important');
      lb.style.setProperty('animation','none','important');
    });
    if(_document&&_document.head){
      const h2cFix=_document.createElement('style');
      h2cFix.setAttribute('data-cecp-h2c-fix','1');
      h2cFix.textContent=H2C_FONT_METRICS_FIX_CSS+'.jp-fermata.has-svg::before,.jp-fermata.has-svg::after{display:none!important;content:none!important;}';
      _document.head.appendChild(h2cFix);
    }
    clonedPage.querySelectorAll('.jp-dot-top>span,.jp-dot-bot>span').forEach(el=>{
      el.textContent='';
    });
    const svgView=(clonedPage.ownerDocument&&clonedPage.ownerDocument.defaultView)||window;
    clonedPage.querySelectorAll('.jp-fermata-svg').forEach(svg=>{
      const col=(svgView&&svgView.getComputedStyle)?(svgView.getComputedStyle(svg).color||'#1c1410'):'#1c1410';
      svg.style.color=col;
      if(svg.closest&&svg.closest('.sw-choral-row')){svg.setAttribute('width','16');svg.setAttribute('height','10');}
      svg.querySelectorAll('[stroke="currentColor"]').forEach(el=>el.setAttribute('stroke',col));
      svg.querySelectorAll('[fill="currentColor"]').forEach(el=>el.setAttribute('fill',col));
    });
    clonedPage.querySelectorAll('.p-punct').forEach(pun=>{
      if(!pun.querySelector('[data-hl]')){
        pun.textContent=pun.textContent;
        return;
      }
      const doc=pun.ownerDocument||_document;
      const frag=doc.createDocumentFragment();
      let curVal=null,curSpan=null,curTxt=null;
      const flushAll=()=>{
        if(curSpan){frag.appendChild(curSpan);curSpan=null;curVal=null;}
        if(curTxt!==null){frag.appendChild(doc.createTextNode(curTxt));curTxt=null;}
      };
      pun.childNodes.forEach(node=>{
        if(node.nodeType===1&&node.matches&&node.matches('.lyric-hl-ch')){
          const hl=node.getAttribute('data-hl');
          const tx=node.textContent||'';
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
      const liveInks=livePage.querySelectorAll('.cecp-ink-layer');
      const clonedInks=clonedPage.querySelectorAll('.cecp-ink-layer');
      for(let i=0;i<liveInks.length&&i<clonedInks.length;i++){
        const lc=liveInks[i],cc=clonedInks[i];
        if(!lc||!cc||!lc.width||!lc.height) continue;
        try{
          cc.width=lc.width;cc.height=lc.height;
          cc.style.display='';
          const cctx=cc.getContext('2d');
          if(cctx) cctx.drawImage(lc,0,0);
        }catch(_){}
      }
    }
  }
  function hasInkInBox(data,w,h,x0,y0,x1,y1){
    const lx=Math.max(0,Math.floor(x0)),ly=Math.max(0,Math.floor(y0));
    const rx=Math.min(w,Math.ceil(x1)),by=Math.min(h,Math.ceil(y1));
    for(let y=ly;y<by;y++){
      for(let x=lx,off=(y*w+lx)*4;x<rx;x++,off+=4){
        if(data[off+3]>0&&Math.min(data[off],data[off+1],data[off+2])<245) return true;
      }
    }
    return false;
  }
  function verifyExportCanvasCompleteness(canvas,page,rect,isOriginalImage){
    const ctx=canvas&&canvas.getContext&&canvas.getContext('2d');
    if(!ctx||canvas.width<=0||canvas.height<=0) return {ok:false,reason:'invalid-canvas'};
    if(isOriginalImage) return {ok:true};
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const scaleX=canvas.width/rect.width,scaleY=canvas.height/rect.height;
    let targets=[];
    if(page.classList.contains('ml-staff-page')){
      const staffs=Array.from(page.querySelectorAll('.ml-staff-canvas svg .abcjs-staff'));
      const fallbacks=staffs.length?staffs:Array.from(page.querySelectorAll('.ml-staff-canvas svg'));
      targets=fallbacks.map(el=>el.getBoundingClientRect()).filter(b=>b.width>2&&b.height>2);
    }else{
      targets=Array.from(page.querySelectorAll('.sw-lrow')).filter(row=>{
        const b=row.getBoundingClientRect();
        if(b.width<=2||b.height<=2) return false;
        return Array.from(row.querySelectorAll('.jp-num,.jp-plain-sym,.p-lyric,.p-chord:not(.empty),.ch-chord-cell,.ch-lyric-cell,.sec-label'))
          .some(el=>/\S/.test(String(el.textContent||'').replace(/[\u00a0\u3164]/g,'')));
      }).map(row=>row.getBoundingClientRect());
    }
    if(!targets.length){
      return hasInkInBox(data,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
        ?{ok:true}:{ok:false,reason:'blank-page'};
    }
    let missing=0;
    for(const box of targets){
      const x0=(box.left-rect.left)*scaleX-4,y0=(box.top-rect.top)*scaleY-4;
      const x1=(box.right-rect.left)*scaleX+4,y1=(box.bottom-rect.top)*scaleY+4;
      if(!hasInkInBox(data,canvas.width,canvas.height,x0,y0,x1,y1)) missing++;
    }
    if(missing>0) return {ok:false,reason:'missing-rows',missing,total:targets.length};
    return {ok:true};
  }
  // Export only: recover the paper margins and, when needed, the empty space
  // between music rows. Draw the original row pixels at ONE uniform scale, so
  // lyrics, chords, beams, octave dots, annotations and ink keep their alignment.
  function exportJianpuImageLayout(canvas,page,rect,cropTop,cropHeight,area){
    const scale=canvas.width/rect.width;
    const top=Math.max(0,Math.floor(cropTop));
    const height=Math.min(canvas.height-top,Math.ceil(cropHeight));
    const pixels=canvas.getContext('2d').getImageData(0,top,canvas.width,height).data;
    const occupied=new Uint8Array(height);
    let left=canvas.width,right=-1,first=height,last=-1;
    for(let y=0;y<height;y++){
      for(let x=0,offset=y*canvas.width*4;x<canvas.width;x++,offset+=4){
        if(pixels[offset+3]>0&&Math.min(pixels[offset],pixels[offset+1],pixels[offset+2])<255){
          occupied[y]=1;left=Math.min(left,x);right=Math.max(right,x);
          first=Math.min(first,y);last=y;
        }
      }
    }
    if(right<left)return null;
    // Keep a small safety gutter around antialiasing and handwritten strokes.
    left=Math.max(0,left-6);right=Math.min(canvas.width,right+7);
    first=Math.max(0,first-6);last=Math.min(height,last+7);
    const width=right-left,naturalHeight=last-first;
    const widthFit=Math.min(area.width/width,area.maxScale||Infinity);
    const rows=Array.from(page.querySelectorAll('.sw-lrow'),row=>row.getBoundingClientRect())
      .filter(box=>box.width>0&&box.height>0).sort((a,b)=>a.top-b.top);
    const gaps=[];
    for(let i=1;i<rows.length;i++){
      const start=Math.max(first,Math.ceil((rows[i-1].bottom-rect.top)*scale-1e-6)-top);
      const end=Math.min(last,Math.floor((rows[i].top-rect.top)*scale+1e-6)-top);
      let run=start,bestStart=start,bestEnd=start;
      for(let y=start;y<=end;y++){
        if(y===end||occupied[y]){
          if(y-run>bestEnd-bestStart){bestStart=run;bestEnd=y;}
          run=y+1;
        }
      }
      // Only remove verified white pixels OUTSIDE the row boxes. Section labels,
      // repeat endings, long slurs and handwritten notes cannot be cut through.
      const capacity=Math.max(0,bestEnd-bestStart-Math.ceil(36/widthFit));
      if(capacity>0)gaps.push({start:bestStart,end:bestEnd,capacity});
    }
    const capacity=gaps.reduce((sum,gap)=>sum+gap.capacity,0);
    const needed=Math.max(0,naturalHeight-area.height/widthFit);
    const fraction=capacity?Math.min(1,needed/capacity):0;
    const strips=[];let cursor=first,removed=0;
    for(const gap of gaps){
      const cut=Math.floor(gap.capacity*fraction+1e-6);
      if(!cut)continue;
      const cutStart=gap.start+Math.floor((gap.end-gap.start-cut)/2);
      strips.push({top:top+cursor,height:cutStart-cursor});
      cursor=cutStart+cut;removed+=cut;
    }
    strips.push({top:top+cursor,height:last-cursor});
    const compactHeight=naturalHeight-removed;
    return {left,width,height:compactHeight,strips,
      scale:Math.min(widthFit,area.height/compactHeight)};
  }
  async function exportRenderedScorePng(pages,opt={}){
    await waitFontsForExport();
    const [capture,logo]=await Promise.all([loadHtml2Canvas(),loadImageForExport(LOGO_SRC)]);
    if(!logo)throw new Error('score export logo unavailable');
    await waitPaint2();
    const stem=safeFileName(opt.title||'score')+'_'+safeFileName(opt.key||'');
    for(let index=0;index<pages.length;index++){
      let page=pages[index],rect=page.getBoundingClientRect();
      if(rect.width<=0||rect.height<=0)throw new Error('rendered score is not visible');
      const isOriginalImage=page.classList.contains('ml-score-image-page');
      let captured=null,canvas=null,lastErr=null;
      const scales=[2000/rect.width,2000/rect.width,Math.min(2000/rect.width,1400/rect.width)];
      for(let attempt=0;attempt<scales.length;attempt++){
        try{
          if(attempt>0){
            if(captured){try{captured.width=0;captured.height=0;}catch(_){}}
            if(typeof opt.onRetryPrepare==='function'){
              const nextPages=await opt.onRetryPrepare(index);
              if(Array.isArray(nextPages)&&nextPages[index])page=nextPages[index];
            }else{
              await waitFontsForExport(2500);
              await waitPaint2();
            }
            rect=page.getBoundingClientRect();
            if(rect.width<=0||rect.height<=0)throw new Error('rendered score is not visible');
          }
          const captureScale=attempt<2?2000/rect.width:Math.min(2000/rect.width,1400/rect.width);
          // Capture the existing page, including its transforms, line spacing, SVG and ink.
          // Notation stays intact; song information and branding are composed around it below.
          captured=await withHtml2CanvasHostFix(()=>capture(page,{
            backgroundColor:'#ffffff',scale:captureScale,
            scrollX:0,scrollY:0,
            windowWidth:Math.max(window.innerWidth,Math.ceil(rect.width)+64),
            windowHeight:Math.max(window.innerHeight,Math.ceil(rect.height)+128),
            useCORS:true,logging:false,foreignObjectRendering:false,
            onclone:(_document,clonedPage)=>{
              isolateCloneForCapture(_document,clonedPage,rect,page);
              clonedPage.querySelectorAll('.sw-lsec-name').forEach(label=>{
                if(label.textContent.trim()===(opt.song?.title||opt.title||'').trim())label.style.visibility='hidden';
              });
              clonedPage.querySelectorAll('.prev-seg').forEach(column=>{
                column.style.setProperty('width',_document.defaultView.getComputedStyle(column).width,'important');
                column.style.setProperty('flex-shrink','0','important');
              });
              const style=_document.createElement('style');
              style.textContent='#music-library .prev-volta::before,#music-library .prev-volta::after,#music-library .jp-volta::before,#music-library .jp-volta::after{display:none!important;}'+
                '#music-library .sw-page .p-lyric{font-weight:500!important;text-shadow:none!important;-webkit-text-stroke:0!important;}'+
                '#music-library .sw-page .p-lyric.bold{font-weight:600!important;}';
              _document.head.appendChild(style);
            },
            // html2canvas clips nested responsive SVG transforms. Paint these natively below.
            // Image-score cards: drop the「打开原图」link and page caption, they are screen UI only.
            ignoreElements:element=>element.matches?.('.sw-page-bar,.sw-page-head,.sw-page-foot,.sw-page-wm,.ml-staff-page-head,.ml-staff-page-foot,.ml-staff-page-wm')||(page.classList.contains('ml-staff-page')&&!!element.closest('.ml-staff-canvas'))||
              (element.matches?.('.ml-score-image-actions,.ml-score-image-error')||(element.tagName==='FIGCAPTION'&&page.classList.contains('ml-score-image-page')))
          }));
          canvas=captured;
          rect=page.getBoundingClientRect();
          const ctx=canvas.getContext('2d');
          if(!ctx)throw new Error('canvas unavailable');
          drawExportEndingRails(canvas,page);
          if(page.classList.contains('ml-staff-page')){
            const scale=canvas.width/rect.width;
            const svgItems=Array.from(page.querySelectorAll('.ml-staff-canvas svg'),svg=>{
              const box=svg.getBoundingClientRect(),copy=svg.cloneNode(true);
              const ink=getComputedStyle(svg);
              copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
              copy.setAttribute('width',String(box.width*scale));copy.setAttribute('height',String(box.height*scale));
              copy.style.cssText='width:'+box.width*scale+'px;height:'+box.height*scale+'px;color:'+ink.color+';fill:'+ink.fill+';';
              const texts=copy.querySelectorAll('text');
              svg.querySelectorAll('text').forEach((text,index)=>{
                const style=getComputedStyle(text);
                for(const name of ['font-family','font-size','font-weight','font-style','fill','stroke'])texts[index].style.setProperty(name,style.getPropertyValue(name));
                if(text.matches('.abcjs-lyric')||text.closest('[data-name="lyric"]')){
                  texts[index].style.setProperty('font-weight','400');
                  texts[index].style.setProperty('stroke','none');
                }
                if(text.matches('.abcjs-title,[data-name="title"]'))texts[index].style.setProperty('font-size',parseFloat(style.fontSize)*1.12+'px');
              });
              copy.querySelectorAll('.abcjs-title,.abcjs-subtitle,.abcjs-composer,.abcjs-tempo,[data-name="title"],[data-name="subtitle"],[data-name="composer"],[data-name="tempo"]').forEach(text=>text.remove());
              return{blob:new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}),dx:box.left-rect.left,dy:box.top-rect.top,w:box.width,h:box.height};
            });
            for(const item of svgItems){
              const image=await blobToImage(item.blob);
              ctx.save();ctx.setTransform(1,0,0,1,0,0);
              ctx.drawImage(image,item.dx*scale,item.dy*scale,item.w*scale,item.h*scale);
              ctx.restore();
            }
            rect=page.getBoundingClientRect();
          }
          const check=verifyExportCanvasCompleteness(canvas,page,rect,isOriginalImage);
          if(check.ok){lastErr=null;break;}
          lastErr=new Error('score export incomplete: '+check.reason+(check.missing?(' ('+check.missing+'/'+check.total+')'):''));
        }catch(attemptErr){
          lastErr=attemptErr;
        }
      }
      if(lastErr||!canvas)throw lastErr||new Error('score export failed');
      const song=opt.song||{};
      const output=document.createElement('canvas');output.width=canvas.width;output.height=canvas.height;
      const targetW=2000,targetH=Math.round(targetW*297/210);
      if(output.width!==targetW||isOriginalImage||Math.abs(output.height-targetH)<=8){
        output.width=targetW;output.height=targetH;
      }
      const outputCtx=output.getContext('2d');
      if(!outputCtx)throw new Error('canvas unavailable');
      const pageTotal=Math.max(1,opt.totalPages||pages.length);
      const pageIdx=opt.pageIndex!=null?opt.pageIndex:index;
      const hdr=computeA4HeaderMetrics(song,opt.title,isOriginalImage,outputCtx,{pageIndex:pageIdx,totalPages:pageTotal});
      const {center,authors,sideGap,metadataY,headerHeight,footerHeight,compact:isCompactHead,pageLabel}=hdr;
      outputCtx.fillStyle='#ffffff';outputCtx.fillRect(0,0,output.width,output.height);
      let cropTop=0,cropHeight=canvas.height;
      rect=page.getBoundingClientRect();
      const notation=page.querySelector('.sw-lb');
      if(notation){
        const box=notation.getBoundingClientRect(),scale=canvas.width/rect.width;
        const freeBoxes=Array.from(notation.querySelectorAll('.sec-label-free'),n=>n.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0);
        const boxTop=freeBoxes.length?Math.min(box.top,...freeBoxes.map(b=>b.top)):box.top;
        const boxBot=freeBoxes.length?Math.max(box.bottom,...freeBoxes.map(b=>b.bottom)):box.bottom;
        cropTop=Math.max(0,Math.floor((boxTop-rect.top)*scale)-24);
        const cropBot=Math.min(canvas.height,Math.ceil((boxBot-rect.top)*scale)+24);
        cropHeight=Math.max(1,cropBot-cropTop);
      }
      if(isOriginalImage){
        const image=page.querySelector('img');
        await ensureExportImgLoaded(image);
        const original=await loadImageForExport(image.currentSrc||image.src);
        if(!original||!(original.naturalWidth>0))throw new Error('original score image unavailable');
        const clean=document.createElement('canvas');clean.width=output.width;clean.height=Math.round(output.width*original.naturalHeight/original.naturalWidth);
        const cleanCtx=clean.getContext('2d');
        cleanCtx.fillStyle='#ffffff';cleanCtx.fillRect(0,0,clean.width,clean.height);
        cleanCtx.drawImage(original,0,0,clean.width,clean.height);
        if(captured&&captured!==clean){try{captured.width=0;captured.height=0;}catch(_){}}
        canvas=clean;cropHeight=clean.height;
        rect=page.getBoundingClientRect();
      }
      if(page.classList.contains('ml-staff-page')){
        const bounds=[];
        for(const ink of page.querySelectorAll('.ml-staff-canvas svg path,.ml-staff-canvas svg text,.ml-staff-canvas svg line')){
          if(ink.closest('defs,.abcjs-title,.abcjs-subtitle,.abcjs-composer,.abcjs-tempo,[data-name="title"],[data-name="subtitle"],[data-name="composer"],[data-name="tempo"]'))continue;
          const box=ink.getBoundingClientRect(),style=getComputedStyle(ink);
          if(box.width>0&&box.height>0&&style.display!=='none'&&style.visibility!=='hidden')bounds.push(box);
        }
        if(bounds.length){
          const scale=canvas.width/rect.width;
          cropTop=Math.max(0,Math.floor((Math.min(...bounds.map(box=>box.top))-rect.top)*scale)-24);
          const bottom=Math.min(canvas.height,Math.ceil((Math.max(...bounds.map(box=>box.bottom))-rect.top)*scale)+24);
          cropHeight=bottom-cropTop;
        }
      }
      const availH=output.height-headerHeight-footerHeight;
      const isShortSong=!!(notation&&page.dataset.scoreMode==='short');
      const sideMargin=64;
      const baseFit=Math.min(availH/cropHeight,(output.width-80)/canvas.width);
      const scoreArea={width:output.width-sideMargin*2,height:availH,maxScale:isShortSong?(1.08*(output.width/canvas.width)):baseFit*1.6};
      const candidate=notation?exportJianpuImageLayout(canvas,page,rect,cropTop,cropHeight,scoreArea):null;
      // An already full-bleed/dense score must never get smaller just to meet the
      // preferred new margins. Keep its previous composition in that case.
      const compact=candidate&&(candidate.scale>baseFit*1.005)?candidate:null;
      const useCrop=compact||(isShortSong&&candidate);
      const fit=useCrop?useCrop.scale:baseFit;
      const sourceLeft=useCrop?useCrop.left:0,sourceWidth=useCrop?useCrop.width:canvas.width;
      const scoreX=(output.width-sourceWidth*fit)/2;
      if(useCrop){
        const maxStartY=Math.max(headerHeight,output.height-footerHeight-useCrop.height*fit);
        let y=isShortSong?Math.min(maxStartY,Math.max(headerHeight,useCrop.strips[0].top)):headerHeight;
        for(const strip of useCrop.strips){
          if(strip.height>0)outputCtx.drawImage(canvas,sourceLeft,strip.top,sourceWidth,strip.height,scoreX,y,sourceWidth*fit,strip.height*fit);
          y+=strip.height*fit;
        }
      }else{
        outputCtx.drawImage(canvas,0,cropTop,canvas.width,cropHeight,scoreX,headerHeight,canvas.width*fit,cropHeight*fit);
      }
      const edgeBoxes=Array.from(page.querySelectorAll(page.classList.contains('ml-staff-page')?'.abcjs-staff':'.sw-lrow'),node=>node.getBoundingClientRect()).filter(box=>box.width>0);
      const pageScale=canvas.width/rect.width;
      const leftEdge=useCrop?Math.min(220,Math.max(40,scoreX)):edgeBoxes.length?Math.min(220,Math.max(40,scoreX+(Math.min(...edgeBoxes.map(box=>box.left))-rect.left)*pageScale*fit)):100;
      const rightEdge=useCrop?Math.max(output.width-220,Math.min(output.width-40,scoreX+sourceWidth*fit)):edgeBoxes.length?Math.max(output.width-220,Math.min(output.width-40,scoreX+(Math.max(...edgeBoxes.map(box=>box.right))-rect.left)*pageScale*fit)):output.width-100;
      if(canvas!==output){try{canvas.width=0;canvas.height=0;}catch(_){}}
      if(captured&&captured!==canvas){try{captured.width=0;captured.height=0;}catch(_){}}
      const metadata=['1='+(opt.key||song.origKey||'C'),song.timeSign||''].filter(Boolean).join('   ');
      if(isCompactHead){
        outputCtx.fillStyle='#241C17';outputCtx.textAlign='left';outputCtx.textBaseline='middle';
        outputCtx.font='700 28px "Noto Serif SC","Songti SC",serif';
        outputCtx.fillText(hdr.title||opt.title||'',leftEdge,metadataY,1100);
        outputCtx.textAlign='right';
        outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        outputCtx.fillText([metadata,pageLabel].filter(Boolean).join('   ·   '),rightEdge,metadataY,650);
      }else{
        outputCtx.fillStyle='#241C17';outputCtx.textAlign='center';outputCtx.textBaseline='middle';
        center.forEach(line=>{outputCtx.font=line.font;outputCtx.fillText(line.text,output.width/2,line.y,output.width-240);});
        outputCtx.textAlign='left';
        outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        if(!isOriginalImage)outputCtx.fillText(metadata,leftEdge,metadataY,950);
        if(!isOriginalImage&&song.bpm)outputCtx.fillText('♩ = '+song.bpm,leftEdge,metadataY+sideGap,900);
        outputCtx.textAlign='right';outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        if(!isOriginalImage)authors.forEach((line,index)=>outputCtx.fillText(line,rightEdge,metadataY+index*sideGap,650));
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
      const ratio=logo.naturalHeight/logo.naturalWidth;
      const logoWidth=Math.min(canvas.width*.6,canvas.height*.4/ratio);
      const logoHeight=logoWidth*ratio;
      outputCtx.save();outputCtx.globalAlpha=.09;
      outputCtx.drawImage(logo,(canvas.width-logoWidth)/2,(canvas.height-logoHeight)/2,logoWidth,logoHeight);
      outputCtx.restore();
      const suffix=pageTotal>1?'_'+(pageIdx+1):'';
      const pngBlob=await canvasToPngBlob(canvas);
      try{canvas.width=0;canvas.height=0;}catch(_){}
      saveBlobAs(pngBlob,stem+suffix+'.png');
      if(pages.length>1&&index<pages.length-1){
        await new Promise(resolve=>setTimeout(resolve,180));
      }
    }
  }

  function withExportJpFix(scope,work){
    const touched=[];
    const setStyle=(el,prop,val,pri='')=>{
      touched.push([el,prop,el.style.getPropertyValue(prop),el.style.getPropertyPriority(prop)]);
      el.style.setProperty(prop,val,pri);
    };
    const styleUnderlineLine=(line,level)=>{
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
    };
    const addTempLine=(wrap,isU2,beforeNode)=>{
      const ln=document.createElement('span');
      ln.className=isU2?'jp-u2-line':'jp-u1-line';
      ln.setAttribute('data-export-temp-line','1');
      wrap.insertBefore(ln,beforeNode||null);
      return ln;
    };
    const nextPaint=()=>new Promise(resolve=>{
      requestAnimationFrame(()=>requestAnimationFrame(resolve));
    });

    // If legacy renderer left border-bottom on number row, convert it to underline element for export.
    scope.querySelectorAll('.jp-lines-wrap').forEach(wrap=>{
      const row=wrap.querySelector('.jp-num-row');
      if(!row) return;
      const cs=getComputedStyle(row);
      const hadBorder=(parseFloat(cs.borderBottomWidth||'0')>0)&&(cs.borderBottomStyle!=='none');
      const hasU1=!!wrap.querySelector('.jp-u1-line');
      if(hadBorder && !hasU1){
        const beforeU2=wrap.querySelector('.jp-u2-line,.jp-u3-line');
        addTempLine(wrap,false,beforeU2||null);
      }
    });

    scope.querySelectorAll('.jp-num-row').forEach(row=>{
      setStyle(row,'padding-bottom','8px');
      setStyle(row,'border-bottom','none');
      setStyle(row,'min-height','1.15em');
      setStyle(row,'display','inline-flex');
      setStyle(row,'align-items','center');
      setStyle(row,'justify-content','center');
    });
    scope.querySelectorAll('.jp-num').forEach(num=>{
      setStyle(num,'line-height','1');
      setStyle(num,'display','inline-block');
      setStyle(num,'vertical-align','baseline');
    });
    scope.querySelectorAll('.jp-plain-bot,.jp-bar-bot').forEach(b=>{
      setStyle(b,'height','22px');
    });
    scope.querySelectorAll('.jp-plain-sym.is-dash').forEach(d=>{
      setStyle(d,'top','-0.12em');
      setStyle(d,'height','1em');
      setStyle(d,'display','inline-flex');
      setStyle(d,'align-items','center');
      setStyle(d,'justify-content','center');
      setStyle(d,'line-height','1');
      setStyle(d,'font-size','19px');
      setStyle(d,'transform','none');
    });
    scope.querySelectorAll('.jp-aug').forEach(a=>{
      setStyle(a,'top','47%');
      setStyle(a,'transform','translateY(-50%)');
      setStyle(a,'right','-5px');
      setStyle(a,'display','block');
    });
    scope.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line').forEach(line=>{
      styleUnderlineLine(line,line.classList.contains('jp-u3-line')?3:(line.classList.contains('jp-u2-line')?2:1));
    });

    return nextPaint()
      .then(work)
      .finally(()=>{
        for(let i=touched.length-1;i>=0;i--){
          const [el,prop,old,pri]=touched[i];
          if(old) el.style.setProperty(prop,old,pri||'');
          else el.style.removeProperty(prop);
        }
        scope.querySelectorAll('[data-export-temp-line="1"]').forEach(n=>n.remove());
      });
  }

  function buildExportClone(panelInner,opt={}){
    const rect=panelInner.getBoundingClientRect();
    const mount=(panelInner&&panelInner.closest&&panelInner.closest('#music-library')) || document.body;
    const host=document.createElement('div');
    host.style.cssText='position:fixed;left:-20000px;top:0;z-index:-1;pointer-events:none;';
    const clone=panelInner.cloneNode(true);
    {
      const srcRows=panelInner.querySelectorAll('.sw-choral-row'),dstRows=clone.querySelectorAll('.sw-choral-row');
      for(let i=0;i<srcRows.length&&i<dstRows.length;i++){
        if(srcRows[i]._choralMeta)dstRows[i]._choralMeta=srcRows[i]._choralMeta;
        const sg=srcRows[i].querySelector('.choral-grid'),dg=dstRows[i].querySelector('.choral-grid');
        if(sg&&dg){
          if(sg._choralNaturalCols)dg._choralNaturalCols=sg._choralNaturalCols;
          if(sg._choralStretchCols)dg._choralStretchCols=sg._choralStretchCols;
          if(sg._choralEvenCols)dg._choralEvenCols=sg._choralEvenCols;
        }
      }
    }
    // CECP-A4-PAGE: 屏幕上为填满 A4 撑开的行距(paddingBottom)不进导出图——导出仍按自然行距排
    clone.querySelectorAll('.sw-lline').forEach(l=>{l.style.paddingBottom='';});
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
    clone.classList.remove('sw-a4-tight','sw-a4-short-x');
    secLabelsReset(clone);
    resetFreeSectionLabels(clone);
    choralResetLayout(clone);
    justifyScoreRowsClear(clone);
    layoutStrictChordsAll(clone,{skipTight:ML_JUSTIFY_ROWS});
    const chExpW=choralMeasureNaturalMaxWidth(clone);
    if(ML_JUSTIFY_ROWS)justifyScoreRows(clone.querySelectorAll('.sw-lrow'),chExpW?{targetWidth:chExpW}:undefined);
    if(opt.tight){
      const tightW=Math.max(1,Math.ceil(clone.scrollWidth||rect.width||0));
      clone.style.width=tightW+'px';
    }
    choralLayoutExtras(clone);
    layoutFreeSectionLabels(clone);
    return {
      node:clone,
      cleanup:()=>host.remove()
    };
  }

  function loadImageForExport(src,opts){
    return new Promise(resolve=>{
      if(!src){ resolve(null); return; }
      const img=new Image();
      img.crossOrigin='anonymous';
      img.onload=()=>{
        const ok=()=>resolve(img);
        if(typeof img.decode==='function') img.decode().then(ok,ok);
        else ok();
      };
      img.onerror=()=>{
        const fetchCors=(/^https?:/i.test(src)&&typeof fetch==='function')
          ?fetch(src,{mode:'cors',cache:'reload'}).then(r=>{
            if(!r.ok) throw new Error('http '+r.status);
            return r.blob();
          }).then(blobToImage)
          :Promise.reject(new Error('no fetch'));
        fetchCors.then(resolve).catch(()=>{
          if(opts&&opts.allowTaint){
            const fallback=new Image();
            fallback.onload=()=>resolve(fallback);
            fallback.onerror=()=>resolve(null);
            fallback.src=src;
          }else{
            resolve(null);
          }
        });
      };
      img.src=src;
    });
  }

  function blobToImage(blob){
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(blob);
      const img=new Image();
      img.onload=()=>{
        const finish=()=>{ URL.revokeObjectURL(url); resolve(img); };
        if(typeof img.decode==='function'){
          img.decode().then(finish,finish);
        }else{
          finish();
        }
      };
      img.onerror=err=>{ URL.revokeObjectURL(url); reject(err); };
      img.src=url;
    });
  }

  function makeExportTextBlack(scope){
    if(!scope||!scope.querySelectorAll) return;
    if(!scope.querySelector('[data-export-symbol-fix="1"]')){
      const style=document.createElement('style');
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
    const nodes=[scope].concat(Array.from(scope.querySelectorAll('*')));
    nodes.forEach(n=>{
      if(!n.style) return;
      if(n.closest&&n.closest('.sec-label')) return;   // 段落标记保留自己的配色（否则边框被刷成黑色）
      n.style.setProperty('color','#111','important');
      n.style.setProperty('-webkit-text-fill-color','#111','important');
      n.style.setProperty('border-color','#111','important');
      n.style.setProperty('text-shadow','none','important');
    });
    scope.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line,.jp-dash-line').forEach(n=>{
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
    const setImp=(el,color)=>{
      el.style.setProperty('color',color,'important');
      el.style.setProperty('-webkit-text-fill-color',color,'important');
    };
    const verseInk=n=>{
      if(n===1)return '#111';
      if(n===2)return '#123577';
      if(n===3)return '#0c442d';
      if(n===4)return '#4e1d68';
      return n>=5?('hsl('+((25+(n-5)*53)%360)+',65%,29%)'):'';
    };
    scope.querySelectorAll('.p-lyric2').forEach(el=>setImp(el,'#123577'));
    scope.querySelectorAll('.p-lyric3').forEach(el=>setImp(el,'#0c442d'));
    scope.querySelectorAll('.p-lyric4').forEach(el=>setImp(el,'#4e1d68'));
    scope.querySelectorAll('.p-lyric-extra').forEach(el=>{
      const raw=parseFloat(el.style.getPropertyValue('--lyric-hue'));
      const hue=isFinite(raw)?raw:25;
      setImp(el,'hsl('+hue+',65%,29%)');
    });
    scope.querySelectorAll('.prev-volta[data-verse]:not([data-volta-multi="1"]),.jp-volta[data-verse]:not([data-volta-multi="1"])').forEach(house=>{
      const ink=verseInk(parseInt(house.dataset.verse,10));
      if(!ink)return;
      house.style.setProperty('--volta-ink',ink);
      house.querySelectorAll('.p-lyric:not(.p-lyric2):not(.p-lyric3):not(.p-lyric4):not(.p-lyric-extra)').forEach(el=>setImp(el,ink));
    });
  }


  function composeA4SongImage(scoreBlob,opt={}){
    return Promise.all([blobToImage(scoreBlob),loadImageForExport(LOGO_SRC)]).then(([scoreImg,logoImg])=>{
      const W=2000,H=2828;
      const canvas=document.createElement('canvas');
      canvas.width=W; canvas.height=H;
      const ctx=canvas.getContext('2d');
      if(!ctx) throw new Error('canvas unavailable');
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,W,H);

      const song=opt.song||{};
      const title=song.title||opt.title||'';
      const subtitle=[song.artist,song.sub].filter(Boolean).join('  ');
      const leftLines=[song.bpm?'♪ = '+song.bpm:'','1= '+(opt.key||song.origKey||'C')+'  '+(song.timeSign||'4/4')].filter(Boolean);

      ctx.fillStyle='#111';
      ctx.textBaseline='top';
      ctx.font='600 24px "DM Mono","Space Mono",monospace';
      leftLines.forEach((line,i)=>ctx.fillText(line,260,130+i*34));
      ctx.textAlign='center';
      ctx.font='900 38px "Noto Serif SC","Songti SC","PingFang SC",serif';
      ctx.fillText(title,W/2,128);
      if(subtitle){
        ctx.font='500 22px "Noto Serif SC","Songti SC","PingFang SC",serif';
        ctx.fillText(subtitle,W/2,182);
      }
      ctx.textAlign='left';

      const area={x:150,y:250,w:1700,h:2460};
      const scale=Math.min(area.w/scoreImg.width,area.h/scoreImg.height);
      const drawW=scoreImg.width*scale;
      const drawH=scoreImg.height*scale;
      const drawX=area.x+(area.w-drawW)/2;
      const drawY=area.y;
      ctx.drawImage(scoreImg,drawX,drawY,drawW,drawH);

      if(logoImg){
        const logoW=1180;
        const logoH=logoW*(logoImg.naturalHeight||logoImg.height)/(logoImg.naturalWidth||logoImg.width);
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
    scope.querySelectorAll('.jp-lines-wrap').forEach(wrap=>{
      wrap.style.position='relative';
      wrap.style.paddingBottom='12px';
      wrap.style.overflow='visible';

      const row=wrap.querySelector('.jp-num-row');
      if(!row) return;
      const cs=getComputedStyle(row);
      const hadBorder=(parseFloat(cs.borderBottomWidth||'0')>0)&&(cs.borderBottomStyle!=='none');
      row.style.borderBottom='none';
      row.style.paddingBottom='0';
      row.style.minHeight='1.15em';
      row.style.display='inline-flex';
      row.style.alignItems='center';
      row.style.justifyContent='center';

      if(hadBorder && !wrap.querySelector('.jp-u1-line')){
        const ul=document.createElement('span');
        ul.className='jp-u1-line';
        wrap.appendChild(ul);
      }

      wrap.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line').forEach(line=>{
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

    scope.querySelectorAll('.jp-num').forEach(num=>{
      num.style.lineHeight='1';
      num.style.display='inline-block';
      num.style.verticalAlign='baseline';
      num.style.height='1em';
      num.style.position='relative';
      num.style.top='-0.12em';
    });
    scope.querySelectorAll('.jp-plain-bot,.jp-bar-bot').forEach(b=>{
      b.style.height='22px';
    });
    scope.querySelectorAll('.jp-plain-sym.is-dash').forEach(d=>{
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
      let dashLine=d.querySelector('.jp-dash-line');
      if(!dashLine){
        dashLine=document.createElement('span');
        dashLine.className='jp-dash-line';
        d.textContent='';
        d.appendChild(dashLine);
      }
      styleJpDashLineEl(dashLine);
    });
    scope.querySelectorAll('.jp-aug').forEach(a=>{
      styleJpAugEl(a);
      a.style.display='block';
    });
    /* 导出时 .jp-lines-wrap 的 padding-bottom 由 4px 变 12px、下划线由 bottom:3/0 变 4/0，
       低音点要跟着重算，否则导出图里点会比屏幕上低 5px */
    scope.querySelectorAll('.jp-dot-bot').forEach(b=>{
      const wrap=b.parentElement;
      if(!wrap||!wrap.classList.contains('jp-wrap'))return;
      if(wrap.parentElement&&/jp-dual-(top|bot)/.test(wrap.parentElement.className||''))return;
      b.style.position='relative';
      b.style.top=wrap.querySelector('.jp-u3-line')?'6px':(wrap.querySelector('.jp-u2-line')?'2px':(wrap.querySelector('.jp-u1-line')?'-2px':'-15.5px'));
    });
  }

  function waitPaint2(){
    return new Promise(resolve=>{
      requestAnimationFrame(()=>requestAnimationFrame(resolve));
    });
  }

  function exportTransposePanel(panelInner,opt={}){
    if(!panelInner) return Promise.reject(new Error('panel missing'));
    const bg=resolveExportBackground(panelInner,opt.bgColor);
    const waitFonts=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
    return waitFonts
      .then(()=>{
        const snap=buildExportClone(panelInner,{tight:!!opt.tight});
        if(opt.hideTransposeOptions){
          const keyZone=snap.node.querySelector('.sw-ks');
          if(keyZone) keyZone.remove();
        }
        normalizeExportNotation(snap.node);
        if(opt.a4) makeExportTextBlack(snap.node);
      exportForceLightChordChips(snap.node);
        if(opt.a4) exportForceLightLyricColors(snap.node);
        lyricHlPrepareExport(snap.node);
        layoutFreeSectionLabels(snap.node);
        if(opt.a4) snap.node.style.setProperty('background','#ffffff','important');
        /* 墨迹进导出:克隆里的 canvas 是空的(位图不随 cloneNode 走),
           换成实时画布的 toDataURL 图片,并等它解码完再截图。 */
        return scoreInkPrepareExport(snap.node,panelInner)
          .then(()=>waitPaint2())
          .then(()=>nodeToPngBlobRobust(snap.node,bg))
          .then(blob=>opt.a4?composeA4SongImage(blob,opt):blob)
          .finally(()=>snap.cleanup());
      })
      .then(blob=>{
        const base=safeFileName(opt.title||'transpose');
        const key=safeFileName(opt.key||'');
        const filename=base+(key?('_'+key):'')+'.png';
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
  const EXPORT_FIT={
    portrait:{W:2000,H:2828},
    landscape:{W:2828,H:2000},
    headerH:250,bottomH:118,sideM:150,
    minLyricPx:24,maxScale:2.6,ss:1.5
  };
  var EXPORT_PAPER_BG='#ffffff';
  function exportMeasureLyricFont(scope){
    const el=scope.querySelector('.p-lyric');
    if(!el)return 19;
    const fs=parseFloat(getComputedStyle(el).fontSize);
    return isFinite(fs)&&fs>0?fs:19;
  }
  function exportApplyTwoColumns(clone,baseW){
    const st=document.createElement('style');
    st.setAttribute('data-export-columns','1');
    st.textContent='.sw-lline{break-inside:avoid;-webkit-column-break-inside:avoid;page-break-inside:avoid;}.sw-lsec{break-inside:auto;}';
    clone.insertBefore(st,clone.firstChild);
    clone.style.columnCount='2';
    clone.style.columnGap='64px';
    clone.style.columnFill='balance';
    clone.style.width=Math.ceil(baseW*2+64)+'px';
  }
  function composeFittedSongImage(scoreBlob,opt,page){
    return Promise.all([blobToImage(scoreBlob),loadImageForExport(LOGO_SRC)]).then(([scoreImg,logoImg])=>{
      const W=page.W,H=page.H;
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('canvas unavailable');
      ctx.fillStyle=EXPORT_PAPER_BG;
      ctx.fillRect(0,0,W,H);
      const song=opt.song||{};
      const title=song.title||opt.title||'';
      const subtitle=[song.artist,song.sub].filter(Boolean).join('  ');
      const leftLines=[song.bpm?'♪ = '+song.bpm:'','1= '+(opt.key||song.origKey||'C')+'  '+(song.timeSign||'4/4')].filter(Boolean);
      ctx.fillStyle='#111';
      ctx.textBaseline='top';
      ctx.font='600 24px "DM Mono","Space Mono",monospace';
      leftLines.forEach((line,i)=>ctx.fillText(line,260,130+i*34));
      ctx.textAlign='center';
      ctx.font='900 38px "Noto Serif SC","Songti SC","PingFang SC",serif';
      ctx.fillText(title,W/2,128);
      if(subtitle){
        ctx.font='500 22px "Noto Serif SC","Songti SC","PingFang SC",serif';
        ctx.fillText(subtitle,W/2,182);
      }
      ctx.textAlign='left';
      const area={x:EXPORT_FIT.sideM,y:EXPORT_FIT.headerH,w:W-EXPORT_FIT.sideM*2,h:H-EXPORT_FIT.headerH-EXPORT_FIT.bottomH};
      // 正常路径下截图已按目标比例渲染，s≈1（无重采样）；
      // 命中 SVG/文本兜底渲染时尺寸不同，此处兜底缩放到适配。
      const s=Math.min(area.w/scoreImg.width,area.h/scoreImg.height,1.001);
      const drawW=scoreImg.width*s,drawH=scoreImg.height*s;
      ctx.drawImage(scoreImg,area.x+(area.w-drawW)/2,area.y,drawW,drawH);
      if(logoImg){
        const logoW=1180;
        const logoH=logoW*(logoImg.naturalHeight||logoImg.height)/(logoImg.naturalWidth||logoImg.width);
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
    scope.querySelectorAll('.p-chord').forEach(ch=>{
      const txt=(ch.textContent||'').replace(/ㅤ/g,'').trim();  // 去 {sp} 补位符再解析
      if(!txt)return;
      const parts=txt.split('/');
      let need=0;
      const root=parts[0].trim();
      if(/^[A-G]/.test(root)&&!/^[A-G][#b♯♭]/.test(root))need++;       // 根音无升降号 → 预留 1
      if(parts.length>1){const bass=parts[1].trim();
        if(/^[A-G]/.test(bass)&&!/^[A-G][#b♯♭]/.test(bass))need++;}    // 有斜杠低音且无升降号 → 再预留 1
      if(!need)return;
      const w=spMeasureWidth(ch,'#');
      if(w>0){
        // 左右各留一半：总宽不变(12调稳定)，但和弦本体仍居中对齐音符（全加右边会把和弦挤向左）
        const half=(w*need/2).toFixed(2);
        const mkSp=()=>{const s=document.createElement('span');s.setAttribute('aria-hidden','true');
          s.style.cssText='display:inline-block;width:'+half+'px;';return s;};
        ch.insertBefore(mkSp(),ch.firstChild);
        ch.appendChild(mkSp());
      }
    });
  }
  function exportSongAsFittedPng(panelInner,opt={}){
    if(!panelInner)return Promise.reject(new Error('panel missing'));
    const waitFonts=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
    const keyPart=safeFileName(opt.key||'');
    const stem=safeFileName(opt.title||'transpose')+(keyPart?('_'+keyPart):'');
    return waitFonts.then(()=>{
      const snap=buildExportClone(panelInner,{tight:!!opt.tight});
      if(opt.hideTransposeOptions){
        const keyZone=snap.node.querySelector('.sw-ks');
        if(keyZone) keyZone.remove();
      }
      normalizeExportNotation(snap.node);
      reserveChordAccidentalWidth(snap.node);   // §4：12 调导出宽度恒定
      makeExportTextBlack(snap.node);
      exportForceLightChordChips(snap.node);
      exportForceLightLyricColors(snap.node);
      lyricHlPrepareExport(snap.node);
      snap.node.style.setProperty('background',EXPORT_PAPER_BG,'important');
      /* 墨迹进导出:同上,克隆的 canvas 是空的,换成实时位图并等解码 */
      return scoreInkPrepareExport(snap.node,panelInner)
        .then(()=>waitPaint2())
        .then(()=>{
          // strict: 克隆里的梁/弧是屏幕坐标, 导出按 max-content 重新排版了, 得按新布局重排(非 strict 为 no-op)
          layoutStrictChordsAll(snap.node,{skipTight:ML_JUSTIFY_ROWS});
          snap.node.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
          layoutStrictArcsAll(snap.node);
          positionVoltaRails(snap.node);
          choralLayoutExtras(snap.node);
          exportForceLightLyricColors(snap.node);
          resolveStrictLabelCollisions(snap.node);
          layoutFreeSectionLabels(snap.node);
          const r1=snap.node.getBoundingClientRect();
          let cw=Math.max(1,r1.width),ch=Math.max(1,r1.height);
          const P=EXPORT_FIT.portrait;
          const targetW = P.W-EXPORT_FIT.sideM*2;
          const targetH = P.H-EXPORT_FIT.headerH-EXPORT_FIT.bottomH;
          const aspectRatio = cw / ch;
          const idealAspect = targetW / targetH;
          let stretched = false;
          console.log('[FittedExport] cw='+cw+' ch='+ch+' aspect='+aspectRatio.toFixed(3)+' ideal='+idealAspect.toFixed(3));
          if (aspectRatio < idealAspect) {
             console.log('[FittedExport] Song is too tall/narrow, stretching wide...');
             stretched = true;
             const expLabels = secLabelsSnapshot(snap.node);  // 拉宽会把音符挪走，段落标记得跟着走(同屏幕那套锚点)
             const stEl = document.createElement('style');
             stEl.textContent = '.sw-lline{margin-bottom:6px !important;} .sw-seg{margin-bottom:2px !important;}';
             snap.node.insertBefore(stEl, snap.node.firstChild);
             const stretchW = Math.min(ch * idealAspect * 0.9, cw * 1.6);
             console.log('[FittedExport] stretchW='+stretchW.toFixed(0)+' (natural cw='+cw+')');
             /* 关键：把 clone 容器宽度撑开，否则 flex 行会被旧宽度压缩 */
             snap.node.style.width = Math.ceil(stretchW) + 'px';
             if(ML_JUSTIFY_ROWS){
               choralResetLayout(snap.node);
               justifyScoreRowsClear(snap.node);
               layoutStrictChordsAll(snap.node,{skipTight:true});
               const chStretchW=Math.max(stretchW,choralMeasureNaturalMaxWidth(snap.node));
               justifyScoreRows(snap.node.querySelectorAll('.sw-lrow'), {targetWidth: chStretchW, ratio: 0.4});
             } else {
               layoutStrictChordsAll(snap.node);
             }
             snap.node.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
             layoutStrictArcsAll(snap.node);
             positionVoltaRails(snap.node);
             choralLayoutExtras(snap.node,{targetWidth:stretchW});
             exportForceLightLyricColors(snap.node);
             snap.node.querySelectorAll('[data-sl-pad]').forEach(el=>{el.style.paddingTop='';el.style.paddingBottom='';el.removeAttribute('data-sl-pad');});
             secLabelsRestore(expLabels);                    // 徽章放回原来那一拍
             layoutFreeSectionLabels(snap.node);
             const r1b=snap.node.getBoundingClientRect();
             cw=Math.max(1,r1b.width);
             ch=Math.max(1,r1b.height);
             console.log('[FittedExport] after stretch: cw='+cw+' ch='+ch+' newAspect='+(cw/ch).toFixed(3));
          }
          const lyricPx=exportMeasureLyricFont(snap.node);
          const sPort=Math.min(
            targetW/cw,
            targetH/ch,
            EXPORT_FIT.maxScale
          );
          /* 拉宽优化后，歌词仍然清晰可读，放宽 minLyricPx 门槛让竖版通过，
             避免白白跳到双栏横版把拉宽效果丢掉 */
          const effectiveMinLyric = stretched ? Math.min(EXPORT_FIT.minLyricPx, 16) : EXPORT_FIT.minLyricPx;
          console.log('[FittedExport] sPort='+sPort.toFixed(3)+' lyricPx='+lyricPx+' rendered='+(sPort*lyricPx).toFixed(1)+' min='+effectiveMinLyric);
          if(sPort*lyricPx>=effectiveMinLyric){
            return nodeToPngBlobRobust(snap.node,EXPORT_PAPER_BG,{scale:sPort*EXPORT_FIT.ss}).then(blob=>({blob,page:P}));
          }
          exportApplyTwoColumns(snap.node,cw);
          return waitPaint2().then(()=>{
            layoutStrictChordsAll(snap.node,{skipTight:ML_JUSTIFY_ROWS});                                     // 双栏重排后和弦避让也要重算
            snap.node.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);   // 双栏重排后再排一次梁/弧
            layoutStrictArcsAll(snap.node);
            positionVoltaRails(snap.node);
            choralLayoutExtras(snap.node);
            exportForceLightLyricColors(snap.node);
            resolveStrictLabelCollisions(snap.node);
            layoutFreeSectionLabels(snap.node);
            const r2=snap.node.getBoundingClientRect();
            const cw2=Math.max(1,r2.width),ch2=Math.max(1,r2.height);
            const L=EXPORT_FIT.landscape;
            const sLand=Math.min(
              (L.W-EXPORT_FIT.sideM*2)/cw2,
              (L.H-EXPORT_FIT.headerH-EXPORT_FIT.bottomH)/ch2,
              EXPORT_FIT.maxScale
            );
            return nodeToPngBlobRobust(snap.node,EXPORT_PAPER_BG,{scale:sLand*EXPORT_FIT.ss}).then(blob=>({blob,page:L}));
          });
        })
        .finally(()=>snap.cleanup());
    }).then(({blob,page})=>composeFittedSongImage(blob,opt,page))
      .then(png=>saveBlobAs(png,stem+'.png'));
  }

  function openSongFromUrl(){
    const songId=getSongIdFromUrl();
    if(!songId||!songs.length) return;
    const target=songs.find(x=>x.id===songId);
    if(target){
      openDetail(target,{fromUrl:true});
      if(ML_EMBED) setupEmbedPlayerToggle();
    }
  }

  /* 嵌入模式：给压扁的播放器加一个 ♪ 展开/收起小图标 */
  function setupEmbedPlayerToggle(){
    if(!ML_EMBED) return;
    const row=root.querySelector('#ml-miniplayer .pl-song-row');
    if(!row||row.querySelector('.ml-embed-toggle')) return;
    const mk=(txt,title,cls,fn)=>{
      const b=document.createElement('button');
      b.type='button'; b.className='ml-embed-toggle'; b.title=title;
      b.setAttribute('aria-label',title); b.textContent=txt;
      b.addEventListener('click',()=>{ b.classList.toggle('on',fn()); });
      row.appendChild(b);
      return b;
    };
    mk('♪','展开或收起播放器','player',()=>root.classList.toggle('ml-embed-player'));
    mk('🥁','展开或收起节拍器','metro',()=>{
      const on=root.classList.toggle('ml-embed-metro');
      if(on){
        const met=root.querySelector('.ml-met');
        if(met) setTimeout(()=>{ try{met.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(_){} },60);
      }
      return on;
    });
  }

  /* 把详情顶栏的实测高度喂给 --ml-detail-hdr，墨迹工具条按它吸顶。
     不写死 62px：顶栏在窄屏和安全区下高度不一样，写死了不是压着就是浮着一条缝。 */
  let _hdrVarRaf=0;
  function syncDetailHeaderVar(){
    cancelAnimationFrame(_hdrVarRaf);
    _hdrVarRaf=requestAnimationFrame(()=>{
      _hdrVarRaf=0;
      const hd=root.querySelector('#ml-detail-header');
      if(!hd||!detail) return;
      const h=Math.round(hd.getBoundingClientRect().height);
      if(h>0) detail.style.setProperty('--ml-detail-hdr',h+'px');
    });
  }
  window.addEventListener('resize',()=>{ if(detail&&detail.classList.contains('open')) syncDetailHeaderVar(); });

  function closeDetail(fromPop){
    if(ML_EMBED) return;   /* 嵌入模式只有一首歌，详情不给关 */
    projClosePanel(); // 关详情页顺手收起投影控制台面板(投影窗口不强制关, 见 projCloseProjector)
    if(!fromPop && _detailStatePushed){
      history.back();
      return;
    }
    const returnToPlayer=!!(fromPop&&_detailReturnPlayer&&history.state?.__mlPlayerView);
    if(window._mlFitCleanup){
      window._mlFitCleanup();
      window._mlFitCleanup=null;
      window._mlFitObs=null;
    }
    destroyAP();
    stopMetronome();
    // 关详情页时把节拍器弹窗一并收起：详情体虽然每首歌重建，
    // 但同一首歌再打开时不该还停在上次开着的状态。
    detail.querySelectorAll('.ml-met-pop').forEach((p)=>{p.hidden=true;});
    detail.querySelectorAll('[data-act="metro"].is-on').forEach((c)=>{c.classList.remove('is-on');});
    _mpSetExpanded(false);
    detail.classList.remove('open');
    root.classList.remove('ml-has-detail-open');
    document.body.classList.remove('ml-detail-lock');
    detail.style.transform='';
    detail.classList.remove('swiping');
    const overlay=$('ml-detail-overlay');
    if(overlay) overlay.style.opacity='';
    _detailStatePushed=false;
    _activeDetailSongId='';
    _activeDetailKey='';
    _detailReturnPlayer=false;
    if(returnToPlayer){
      _mpExpanded=true;
      $('ml-player-view')?.classList.add('open');
      document.body.style.overflow='hidden';
      $('ml-player-view-score')?.focus({preventScroll:true});
    }else{
      setSongUrl('', true);
    }
    /* 关详情之后列表要重新布局，内容高度是一帧帧长回来的。
       只在下一帧还原一次的话，那一刻的最大可滚距离可能还不够，
       scrollTo 会被浏览器夹小 —— 1440 宽下实测 2600 还原成 2199。
       所以连着几帧重试，坐标坐稳了就停。 */
    if(!returnToPlayer)renderHomePanels();
    const wantTop=_detailReturnScroll||0;
    let restoreTries=0;
    const restoreScroll=()=>{
      const el=mlScroller();
      el.scrollTo({top:wantTop,left:0,behavior:'auto'});
      if(Math.abs(el.scrollTop-wantTop)>1 && ++restoreTries<12) requestAnimationFrame(restoreScroll);
    };
    requestAnimationFrame(restoreScroll);
  }

  function tryColor(el, prop){
    if(!el)return '';
    const v=getComputedStyle(el).getPropertyValue(prop).trim();
    return v && v!=='transparent' && v!=='rgba(0, 0, 0, 0)' ? v : '';
  }

  function getStoredTheme(){
    try{
      const stored=localStorage.getItem(THEME_KEY)||'system';
      return THEME_MODES.includes(stored)?stored:'system';
    }catch(_){
      return 'system';
    }
  }

  function getResolvedTheme(mode=getStoredTheme()){
    if(mode==='light'||mode==='dark') return mode;
    try{
      return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
    }catch(_){
      return 'light';
    }
  }

  function applyMusicTheme(mode=getStoredTheme(),persist=false){
    const resolved=getResolvedTheme(mode);
    const html=document.documentElement;
    html.setAttribute('data-theme',mode);
    html.setAttribute('data-resolved-theme',resolved);
    if(persist){
      try{ localStorage.setItem(THEME_KEY,mode); }catch(_){}
    }
    const meta=document.querySelector('meta[name="theme-color"]:not([media])')||document.createElement('meta');
    meta.setAttribute('name','theme-color');
    meta.setAttribute('content',resolved==='dark'?'#000000':'#F4EFE7');
    if(!meta.parentNode) document.head.appendChild(meta);
    const btn=$('ml-nav-theme');
    if(btn){
      const label=mode==='system'?'跟随系统':mode==='light'?'浅色':'深色';
      btn.innerHTML=mode==='system'?icon('system'):mode==='light'?icon('sun'):icon('theme');
      btn.setAttribute('aria-label',uiText('nav.theme','主题')+' · '+uiText('theme.'+mode,label));
      btn.title=uiText('nav.theme','主题')+' · '+uiText('theme.'+mode,label);
    }
    syncDockUtilities();
    syncHaloTheme();
  }

  function initMusicTheme(){
    applyMusicTheme(getStoredTheme(),false);
  }

  function cycleMusicTheme(){
    const cur=getStoredTheme();
    const next=THEME_MODES[(THEME_MODES.indexOf(cur)+1)%THEME_MODES.length]||'system';
    applyMusicTheme(next,true);
    showToast(uiText('nav.theme','主题')+' · '+uiText('theme.'+next,next));
  }

  function syncHaloTheme(){
    const rb=root.style;
    const html=document.documentElement;
    const mode=html.getAttribute('data-resolved-theme')||getResolvedTheme();
    const dark=mode==='dark';

    /* ⚠️ 这是深色调色板的**第三个**来源：这里直接往 root 写内联变量，会盖过样式表里
       两处 `html[data-resolved-theme="dark"]` 的定义。只改 CSS 不改这里 = 白改。
       中性黑灰 + 赤陶橙（与浅色模式 #C76524 同色相的提亮版）。 */
    const palette=dark ? {
      bg:'#000000',
      bg2:'#161616',
      bg3:'#202020',
      accent:'#E8845A',
      accentHover:'#F09B72',
      accentSoft:'rgba(232,132,90,.16)',
      text:'#f7f3e8',
      text2:'rgba(247,243,232,.72)',
      text3:'rgba(247,243,232,.46)',
      border:'rgba(255,255,255,0.14)',
      borderMd:'rgba(255,255,255,0.24)',
      shadow:'0 18px 48px rgba(0,0,0,.28),0 1px 0 rgba(255,255,255,.04) inset',
      hero:'radial-gradient(circle at top left, rgba(232,132,90,.2), transparent 28%),linear-gradient(135deg,#0E0E0E 0%,#202020 58%,#0B0B0B 100%)',
      panel:'rgba(22,22,22,.72)',
      chip:'rgba(32,32,32,.92)',
      card:'linear-gradient(180deg,rgba(32,32,32,.94),rgba(22,22,22,.96))',
      cardHover:'linear-gradient(180deg,rgba(42,42,42,.98),rgba(26,26,26,.98))',
      detail:'radial-gradient(circle at top, rgba(232,132,90,.12), transparent 26%),linear-gradient(180deg,#202020 0%,#0E0E0E 100%)'
    } : {
      bg:'#F4EFE7',
      bg2:'#FFFDF9',
      bg3:'#EEE6DB',
      accent:'#C76524',
      accentHover:'#A9501A',
      accentSoft:'#F8E7D8',
      text:'#241C17',
      text2:'#6F655D',
      text3:'#9A8F85',
      border:'#E9E0D8',
      borderMd:'rgba(87,63,45,.18)',
      shadow:'0 1px 2px rgba(58,39,28,.05),0 18px 44px rgba(83,54,35,.08)',
      hero:'radial-gradient(circle at top left, rgba(255,255,255,.78), transparent 34%),linear-gradient(135deg,#fffdf9 0%,#f4efe7 54%,#eee6db 100%)',
      panel:'rgba(255,253,249,.76)',
      chip:'rgba(255,253,249,.9)',
      card:'linear-gradient(180deg,rgba(255,253,249,.96),rgba(248,241,232,.94))',
      cardHover:'linear-gradient(180deg,#fffdf9,#f8f1e8)',
      detail:'radial-gradient(circle at top, rgba(255,255,255,.78), transparent 30%),linear-gradient(180deg,#fffdf9 0%,#f4efe7 100%)'
    };

    /* 这 18 个调色板变量已于 2026-08-27 收敛到 musiclib.css 的「调色板单一来源」块。
       原来在这里写行内值，会盖过样式表里的 7 处定义 —— 于是「只改 CSS = 白改」，
       这个坑吃掉过两轮。现在颜色只由 CSS 决定，明暗两态的值是从改造前运行时逐个量出来的，
       呈现完全一致。上面那个 palette 对象保留作为**取值出处的记录**（已不再写入 DOM），
       改配色请改 musiclib.css，别改这里。 */
    root.dataset.theme=mode;
  }

  function colorMix(color, alpha){
    if(color.startsWith('rgb')){
      const m=color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      if(m)return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
    }
    if(color.startsWith('#')){
      const hex=color.slice(1);
      const full=hex.length===3?hex.split('').map(x=>x+x).join(''):hex;
      const r=parseInt(full.slice(0,2),16),g=parseInt(full.slice(2,4),16),b=parseInt(full.slice(4,6),16);
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return `rgba(0,122,255,${alpha})`;
  }

  function observeThemeChanges(){
    if(_themeObserver)_themeObserver.disconnect();
    _themeObserver=new MutationObserver(()=>syncHaloTheme());
    _themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class','style','data-theme','data-resolved-theme']});
    _themeObserver.observe(document.body,{attributes:true,attributeFilter:['class','style','data-theme']});
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>applyMusicTheme(getStoredTheme(),false));
  }

  // Keep the catalog in the existing asynchronous song cache, never in localStorage.
  const SONG_CATALOG_CACHE='cecp-musiclib-data-v1';
  const SONG_CATALOG_URL=new URL('__song-catalog-v1.json',staffAssetBase).href;
  let songCatalogEntries=[],songLoadPromise=null;
  async function readSongCatalog(){
    try{
      const cache=await caches.open(SONG_CATALOG_CACHE);
      const response=await cache.match(SONG_CATALOG_URL,{ignoreVary:true});
      if(!response)return [];
      const snapshot=await response.json();
      if(snapshot.v!==1||!Array.isArray(snapshot.entries))return [];
      return snapshot.entries.filter(entry=>entry&&typeof entry.name==='string'&&entry.name.endsWith('.json')&&entry.song&&typeof entry.song.id==='string'&&entry.song.id);
    }catch(_){return [];}
  }
  async function saveSongCatalog(entries){
    try{
      const cache=await caches.open(SONG_CATALOG_CACHE);
      await cache.put(SONG_CATALOG_URL,new Response(JSON.stringify({v:1,entries}),{headers:{'Content-Type':'application/json'}}));
    }catch(_){} // Storage full/private browsing must not prevent listening or editing.
  }
  async function fetchSongCatalog(files,previous,rawBase){
    const base=rawBase||RAW_BASE;
    const cached=new Map(previous.map(entry=>[entry.name,entry]));
    const entries=new Array(files.length);
    let next=0;
    // Bound requests and JSON parsing instead of starting hundreds of fetches at once.
    async function worker(){
      while(next<files.length){
        const index=next++,file=files[index],old=cached.get(file.name);
        if(old&&file.sha&&old.sha===file.sha){entries[index]=old;continue;}
        try{
          const response=await fetch(base+file.name,{cache:'no-store'});
          if(!response.ok)throw new Error('Song request failed');
          const song=await response.json();
          if(!song||typeof song.id!=='string'||!song.id)throw new Error('Invalid song');
          entries[index]={name:file.name,sha:response.headers.get('X-CECP-Song-Cache')==='fallback'?'':(file.sha||''),song};
        }catch(_){entries[index]=old||null;}
      }
    }
    await Promise.all(Array.from({length:Math.min(6,files.length)},()=>worker()));
    return entries.filter(Boolean);
  }
  function publishSongCatalog(entries,initial){
    songCatalogEntries=entries;
    songs=entries.map(entry=>enrichSong(entry.song));
    $('ml-loading').style.display='none';
    $('ml-count').textContent=songs.length+' 首';
    if(initial)applyUrlState();
    renderWorshipPicks();
    render();
    window.dispatchEvent(new CustomEvent('cecp:musiclib-songs-loaded',{detail:{songs:songs.slice()}}));
    schedulePinyinPreload();
    if(initial)_mpRestorePlayback();
    // A background refresh must not reopen a score or reset the reader's scroll/key.
    if(initial||!_activeDetailSongId)openSongFromUrl();
  }
  function loadSongs(opts={}){
    if(songLoadPromise)return songLoadPromise;
    songLoadPromise=loadSongCatalog(opts).finally(()=>{songLoadPromise=null;});
    return songLoadPromise;
  }
  async function loadSongCatalog(opts){
    try{
      if(opts.refresh)showToast('正在刷新诗歌库');
      if(!songs.length){
        const cached=await readSongCatalog();
        if(cached.length)publishSongCatalog(cached,true);
      }
      let files=null,workerCommitSha='';
      if(GITHUB_API.includes('api.github.com/repos/CYE04/songs')&&typeof location!=='undefined'&&/^https?:$/.test(location.protocol)){
        try{
          const ac=typeof AbortController!=='undefined'?new AbortController():null;
          const t=ac?setTimeout(()=>ac.abort(),2500):0;
          const mRes=await fetch('./api/catalog-meta'+(opts.refresh?'?refresh=1':''),{cache:opts.refresh?'no-store':'default',signal:ac?.signal});
          if(t)clearTimeout(t);
          if(mRes.ok){
            const ct=mRes.headers.get('content-type')||'';
            if(ct.includes('application/json')){
              const meta=await mRes.json();
              if(meta&&Array.isArray(meta.files)&&meta.files.length){
                files=meta.files;
                if(typeof meta.commitSha==='string'&&/^[0-9a-f]{40}$/i.test(meta.commitSha))workerCommitSha=meta.commitSha;
              }
            }
          }
        }catch(_){}
      }
      if(!files){
        const res=await fetch(GITHUB_API+'?t='+Date.now(),{cache:'no-store'});
        if(!res.ok)throw new Error('Song list request failed');
        files=await res.json();
      }
      const jsons=files.filter(f=>f.name.endsWith('.json')&&f.name!=='test.json');
      const prevMap=new Map(songCatalogEntries.map(e=>[e.name,e]));
      const hasRealChanges=GITHUB_API.includes('api.github.com/repos/CYE04/songs')&&jsons.some(f=>f.sha&&/^[0-9a-f]{40}$/i.test(f.sha)&&(!prevMap.get(f.name)||prevMap.get(f.name).sha!==f.sha));
      let rawBase=RAW_BASE;
      if(hasRealChanges&&workerCommitSha){
        rawBase='https://raw.githubusercontent.com/CYE04/songs/'+workerCommitSha+'/';
      }else if(hasRealChanges){
        try{
          const cRes=await fetch('https://api.github.com/repos/CYE04/songs/commits/main?t='+Date.now(),{cache:'no-store'});
          if(cRes.ok){
            const cData=await cRes.json();
            if(cData&&typeof cData.sha==='string'&&/^[0-9a-f]{40}$/i.test(cData.sha)){
              rawBase='https://raw.githubusercontent.com/CYE04/songs/'+cData.sha+'/';
            }
          }
        }catch(_){}
      }
      const activeId=(typeof _activeDetailSongId!=='undefined'&&_activeDetailSongId)?_activeDetailSongId:'';
      const prevActive=activeId?songCatalogEntries.find(e=>e.song&&e.song.id===activeId):null;
      const entries=await fetchSongCatalog(jsons,songCatalogEntries,rawBase);
      if(jsons.length&&!entries.length)throw new Error('No songs available');
      loadSongs._lastSyncAt=Date.now();
      const changed=entries.length!==songCatalogEntries.length||entries.some((entry,i)=>entry!==songCatalogEntries[i]);
      if(changed||!songs.length){
        publishSongCatalog(entries,!songs.length);
        if(activeId&&prevActive){
          const nextActive=entries.find(e=>e.song&&e.song.id===activeId);
          if(nextActive&&nextActive!==prevActive&&(nextActive.sha!==prevActive.sha||JSON.stringify(nextActive.song)!==JSON.stringify(prevActive.song))&&typeof detail!=='undefined'&&detail&&detail.classList.contains('open')&&typeof openDetail==='function'){
            const updatedSong=songs.find(x=>x.id===activeId);
            if(updatedSong){
              const panelWasOpen=!!detail.querySelector('.sw-panel.open');
              openDetail(updatedSong);
              if(panelWasOpen)detail.querySelector('[data-act="key"]')?.click();
              if(typeof showToast==='function')showToast('《'+updatedSong.title+'》已自动更新');
            }
          }
        }
      }
      void saveSongCatalog(entries);
      if(opts.refresh)showToast('诗歌库已刷新');
    }catch(e){
      if(songs.length){
        if(opts.refresh)showToast('刷新暂时失败，继续使用已缓存的诗歌');
        return;
      }
      $('ml-loading').innerHTML='<div style="color:#ff3b30;font-size:14px">载入失败，请刷新重试</div>';
      throw e;
    }
  }

  const _lyricSearchCache=new WeakMap();
  function hasLyricMatch(s,q){
    if(!s||!q)return false;
    const norm=v=>String(v||'').toLowerCase().replace(/[\s，。、；：？！…—―～·,.!?;:]/g,'');
    let verses=_lyricSearchCache.get(s);
    if(!verses){
      verses=[];
      for(const sec of s.sections||[]){
        const lanes=[];
        for(const line of sec.lines||[]){
          const arr=(typeof choralLineLyricSegs==='function')?choralLineLyricSegs(line):(Array.isArray(line)?line:(Array.isArray(line?.line)?line.line:[]));
          arr.forEach(seg=>songLyricKeys(seg).forEach((key,i)=>{
            const value=s.align==='strict'?CecpStrictAlign.strictLyricPlain(seg[key]):seg[key];
            lanes[i]=(lanes[i]||'')+norm(value);
          }));
        }
        verses.push(...lanes.filter(Boolean));
      }
      _lyricSearchCache.set(s,verses);
    }
    const needle=norm(q);
    return !!needle&&verses.some(text=>text.includes(needle));
  }
  function getFilteredSongs(){
    const q=String(query||'').trim().toLowerCase();
    return songs.filter(s=>{
      const artistKey=(s.displayArtist||s.source||s.artist||'').trim();
      if(sourceFilter!=='全部'&&artistKey!==sourceFilter)return false;
      if(albumFilter!=='全部'&&getAlbumGroupName(s)!==albumFilter)return false;
      if(toneFilter.length&&!toneFilter.includes(songEffectiveKey(s)))return false;
      if(!filterByIntent(s)||!filterBySpeed(s)||!filterByEra(s))return false;
      return !q||[s.title,s.artist,s.displayArtist,s.source,s.album,s.sub].some(v=>String(v||'').toLowerCase().includes(q))||hasLyricMatch(s,q)||pinyinQueryMatch(s,q);
    });
  }
  function lower(v){ return String(v||'').trim().toLowerCase(); }
  function escapeRegExp(v){ return String(v||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
  function cleanText(v){ return String(v||'').replace(/\s+/g,' ').trim(); }
  function detectSongSource(song){
    const artist=(song.artist||'').trim();
    const haystack=lower([song.artist,song.sub,song.title].filter(Boolean).join(' '));
    if(artist){
      const direct=SOURCE_RULES.find(rule=>rule.name!=='其他' && (lower(rule.name)===lower(artist) || rule.patterns.some(p=>lower(artist).includes(lower(p)))));
      if(direct) return direct.name;
      return artist;
    }
    const matched=SOURCE_RULES.find(rule=>rule.name!=='其他' && rule.patterns.some(p=>haystack.includes(lower(p))));
    return matched ? matched.name : '其他';
  }
  function parseAlbumInfo(song){
    const sub=cleanText(song.sub);
    const explicitAlbum=cleanText(song.album);
    const explicitYear=cleanText(song.albumYear);
    if(explicitAlbum){
      return {
        album:cleanText(explicitAlbum.replace(/\s*[（(]\d{4}[）)]\s*$/,'')),
        albumYear:explicitYear
      };
    }
    if(!sub) return {album:'',albumYear:''};

    let album='';
    let year='';
    let m=sub.match(/[【《]([^】》]+)[】》]\s*[（(]?(\d{4})?[）)]?/);
    if(m){
      album=cleanText(m[1]);
      year=m[2]||'';
    }

    if(!year){
      m=sub.match(/[（(【《]?(20\d{2})[）)】》]?/);
      if(m) year=m[1]||'';
    }

    if(album){
      return {album,albumYear:year};
    }
    return {album:'',albumYear:year};
  }
  function getAlbumBase(song){
    const album=cleanText(song.album);
    const year=cleanText(song.albumYear);
    if(!album) return '';
    if(!year) return album;
    return cleanText(album.replace(new RegExp(`[（(]?${escapeRegExp(year)}[）)]?$`),''));
  }
  function getSongSubDetails(song){
    let details=cleanText(song.sub);
    if(!details) return '';
    const source=cleanText(song.displayArtist||song.artist||song.source);
    const albumBase=getAlbumBase(song);
    const year=cleanText(song.albumYear);

    if(source) details=details.replace(new RegExp(`^${escapeRegExp(source)}\\s*`),'').trim();
    if(albumBase && year){
      details=details
        .replace(new RegExp(`^[【《]?${escapeRegExp(albumBase)}[】》]?\\s*[（(【《]?${escapeRegExp(year)}[）)】》]?\\s*`),'')
        .replace(new RegExp(`^(?:儿童)?专辑\\s+${escapeRegExp(albumBase)}\\s+${escapeRegExp(year)}\\s*`,'i'),'')
        .trim();
    }
    if(albumBase){
      details=details.replace(new RegExp(`^[【《]?${escapeRegExp(albumBase)}[】》]?\\s*`),'').trim();
    }
    if(year){
      details=details.replace(new RegExp(`^[（(【《]?${escapeRegExp(year)}[）)】》]?\\s*`),'').trim();
    }
    return details.replace(/^[·•｜|/，、,:：;\-\s]+/,'').trim();
  }
  function getSongCardOverline(song){
    return song.album || song.source || song.displayArtist || '诗歌';
  }
  function getSongCardMeta(song){
    const meta=[];
    if(song.displayArtist) meta.push(song.displayArtist);
    const details=getSongSubDetails(song);
    if(details) meta.push(details);
    return meta.join(' · ');
  }
  function getSongDetailSub(song){
    return song.album || song.sub || song.displayArtist || '用于练习、学习与敬拜辅助';
  }
  function getSongDetailNote(song){
    if(!song.album) return '';
    const meta=[];
    if(song.displayArtist) meta.push(song.displayArtist);
    const details=getSongSubDetails(song);
    if(details) meta.push(details);
    return meta.join(' · ');
  }
  function getWorshipDayKey(){
    try{
      return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    }catch(_){
      return new Date().toISOString().slice(0,10);
    }
  }
  function hashString(str){
    let h=2166136261;
    for(let i=0;i<str.length;i++){
      h^=str.charCodeAt(i);
      h=Math.imul(h,16777619);
    }
    return h>>>0;
  }
  function seededRandom(seed){
    let t=seed>>>0;
    return function(){
      t+=0x6D2B79F5;
      let r=Math.imul(t^(t>>>15),1|t);
      r^=r+Math.imul(r^(r>>>7),61|r);
      return ((r^(r>>>14))>>>0)/4294967296;
    };
  }
  function getDailyWorshipPicks(){
    const day=getWorshipDayKey();
    const cacheKey='cecp:musiclib:worship-picks:'+day;
    const usable=songs.filter(s=>s&&s.id&&s.title).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    if(!usable.length) return {day,picks:[]};
    try{
      const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');
      if(cached&&cached.day===day&&Array.isArray(cached.ids)){
        const picks=cached.ids.map(id=>usable.find(s=>s.id===id)).filter(Boolean);
        if(picks.length) return {day,picks:picks.slice(0,Math.min(3,usable.length))};
      }
    }catch(_){}

    const rand=seededRandom(hashString('CECP-WORSHIP-PICKS:'+day));
    const pool=usable.slice();
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(rand()*(i+1));
      const tmp=pool[i]; pool[i]=pool[j]; pool[j]=tmp;
    }
    const picks=pool.slice(0,Math.min(3,pool.length));
    try{
      Object.keys(localStorage).forEach(key=>{
        if(key.startsWith('cecp:musiclib:worship-picks:')&&!key.endsWith(day)) localStorage.removeItem(key);
      });
      localStorage.setItem(cacheKey,JSON.stringify({day,ids:picks.map(s=>s.id),savedAt:Date.now()}));
    }catch(_){}
    return {day,picks};
  }
  function getSongLyricHighlight(song){
    const strict=!!(song&&song.align==='strict');   // strict: 歌词里的 @ 是空位标记，展示前必须剥掉
    for(const sec of song.sections||[]){
      for(const line of sec.lines||[]){
        const arr=choralPrimaryLyricSegs(line);
        const text=arr.map(c=>{
          const raw=c.lyric||c.lyric2||'';
          return cleanText(strict?CecpStrictAlign.strictLyricPlain(raw):raw);
        }).join('');
        const cleaned=cleanText(text.split(SP_TOKEN).join(' ').replace(/[ㅤ|｜，,。.!！?？、；;]/g,' '));
        if(cleaned&&cleaned.length>=6) return cleaned.length>34?cleaned.slice(0,34)+'…':cleaned;
      }
    }
    return song.sub||'愿这首歌帮助你安静、敬拜与祷告。';
  }
  function getWorshipTags(song,index){
    return [
      `今日第 ${index+1} 首`,
      song.origKey?`调性 ${song.origKey}`:'',
      song.bpm?`速度 ${song.bpm}`:'',
      hasSongAudio(song)?'有音频':''
    ].filter(Boolean);
  }
  function setWorshipHero(song,index){
    const section=$('ml-worship-picks');
    if(!section||!song) return;
    section.dataset.activeId=song.id;
    section.style.setProperty('--ml-cover-color',_mpSongAccent(song));
    if(song.cover) readCoverColor(song.cover).then(color=>{
      if(section.dataset.activeId===String(song.id)) section.style.setProperty('--ml-cover-color',color);
    });
    section.style.setProperty('--wp-cover',song.cover?`url("${String(song.cover).replace(/"/g,'\\"')}")`:'none');
    $('ml-wp-title').textContent=song.title||'今日敬拜推荐';
    $('ml-wp-artist').textContent=song.displayArtist||song.artist||song.source||'诗歌';
    $('ml-wp-lyric').textContent=getSongLyricHighlight(song);
    $('ml-wp-tags').innerHTML=getWorshipTags(song,index).map(t=>`<span>${t}</span>`).join('');
    $('ml-wp-play').disabled=!hasSongAudio(song);
    $('ml-wp-open').disabled=false;
  }
  function renderWorshipPicks(){
    const box=$('ml-worship-picks'),list=$('ml-wp-list');
    if(!box||!list) return;
    const {day,picks}=getDailyWorshipPicks();
    box.dataset.day=day;
    if(!picks.length){
      list.innerHTML='<div class="ml-wp-card is-empty">今日推荐正在载入</div>';
      return;
    }
    setWorshipHero(picks[0],0);
    list.innerHTML=picks.map((song,index)=>`
      <button class="ml-wp-card${index===0?' active':''} ml-reveal is-visible" type="button" data-id="${song.id}">
        <span class="ml-wp-card-cover">${song.cover?`<img src="${song.cover}" alt="" loading="lazy">`:'<span>♪</span>'}</span>
        <span class="ml-wp-card-copy">
          <span class="ml-wp-card-kicker">推荐 0${index+1}</span>
          <strong>${song.title||'未命名诗歌'}</strong>
          <small>${song.displayArtist||song.artist||song.source||'诗歌'}</small>
        </span>
        <span class="ml-wp-card-tag">${song.origKey?`调性 ${song.origKey}`:(song.bpm?`速度 ${song.bpm}`:'今日推荐')}</span>
      </button>
    `).join('');
    list.querySelectorAll('.ml-wp-card[data-id]').forEach((btn,index)=>{
      btn.addEventListener('click',()=>{
        const song=picks.find(s=>s.id===btn.dataset.id);
        if(!song) return;
        list.querySelectorAll('.ml-wp-card').forEach(el=>el.classList.remove('active'));
        btn.classList.add('active');
        setWorshipHero(song,index);
      });
    });
    if($('ml-wp-play')) $('ml-wp-play').onclick=()=>{
      const song=songs.find(s=>s.id===box.dataset.activeId);
      if(song) playWorshipPick(song);
    };
    if($('ml-wp-open')) $('ml-wp-open').onclick=()=>{
      const song=songs.find(s=>s.id===box.dataset.activeId);
      if(song) openDetail(song);
    };
    observeRevealItems();
  }
  function playWorshipPick(song){
    if(!hasSongAudio(song)) return;
    _mpBind();
    const idx=_mpAddToQueue(song);
    _mpPlayIdx(idx,true);
  }
  function bindWorshipPicksEffects(){
    const box=$('ml-worship-picks');
    if(!box) return;
    box.addEventListener('pointermove',e=>{
      const r=box.getBoundingClientRect();
      box.style.setProperty('--wp-mx',((e.clientX-r.left)/Math.max(r.width,1)*100).toFixed(2)+'%');
      box.style.setProperty('--wp-my',((e.clientY-r.top)/Math.max(r.height,1)*100).toFixed(2)+'%');
    });
    observeRevealItems();
  }
  function observeRevealItems(){
    const items=root.querySelectorAll('.ml-reveal:not(.is-visible)');
    if(!items.length) return;
    if(!_revealObserver){
      _revealObserver=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          if(entry.isIntersecting){
            entry.target.classList.add('is-visible');
            _revealObserver.unobserve(entry.target);
          }
        });
      },{threshold:.16,rootMargin:'0px 0px -6% 0px'});
    }
    items.forEach(el=>_revealObserver.observe(el));
  }
  function updateWorshipGreeting(){
    const main=$('ml-wp-greeting-main'),sub=$('ml-wp-greeting-sub');
    if(!main||!sub) return;
    const now=new Date();
    const h=now.getHours();
    const greeting=uiText(h<11?'home.morning':h<17?'home.afternoon':'home.evening',h<11?'早安':h<17?'午安':'晚上好');
    main.textContent=greeting;
    const greetTitle=$('ml-greet-title');
    if(greetTitle)greetTitle.textContent=greeting;
    const timeStr=now.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
    sub.textContent=timeStr;
    const pill=$('ml-weather-pill');
    loadWorshipWeather().then(text=>{
      /* 定位失败/被拒绝时 text 为空：不冒充显示某个固定地区的天气，
         只保留问候语，天气 pill 明确提示未获取到定位。 */
      if(text){
        sub.textContent=timeStr+' · '+text;
        if(pill) pill.textContent=text;
      }else{
        sub.textContent=timeStr;
        if(pill) pill.textContent='未获取定位';
      }
    }).catch(()=>{
      sub.textContent=timeStr;
      if(pill) pill.textContent='未获取定位';
    });
  }
  /**
   * 反向地理编码：坐标 -> 城市名。用 BigDataCloud 的免费客户端接口
   * （无需 API key，专为浏览器直连设计），查不到/超时/出错一律返回
   * 空字符串，调用方据此静默省略地名，不冒充一个不准确的地点。
   */
  async function reverseGeocodeCity(lat,lon){
    try{
      const ctrl=new AbortController();
      const timer=setTimeout(()=>ctrl.abort(),4000);
      const url=`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh`;
      const data=await fetch(url,{cache:'no-store',signal:ctrl.signal}).then(r=>r.ok?r.json():null);
      clearTimeout(timer);
      return (data&&(data.city||data.locality||data.principalSubdivision))||'';
    }catch(_){ return ''; }
  }
  async function loadWorshipWeather(){
    const now=Date.now();
    if(_weatherCache&&now-_weatherCache.at<30*60*1000) return _weatherCache.text;
    const pos=await new Promise(resolve=>{
      if(!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude}),
        ()=>resolve(null),
        {maximumAge:60*60*1000,timeout:6000}
      );
    });
    if(!pos) return ''; /* 定位不可用/被拒绝/超时：不用写死坐标冒充天气 */
    const weatherUrl=`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat.toFixed(3)}&longitude=${pos.lon.toFixed(3)}&current=temperature_2m,weather_code&timezone=auto`;
    const [data,city]=await Promise.all([
      fetch(weatherUrl,{cache:'no-store'}).then(r=>r.ok?r.json():null),
      reverseGeocodeCity(pos.lat,pos.lon)
    ]);
    const cur=data&&data.current;
    if(!cur) return '';
    const label=weatherCodeLabel(cur.weather_code);
    const text=(city?city+' · ':'')+`${label} ${Math.round(cur.temperature_2m)}°C`;
    _weatherCache={at:now,text};
    return text;
  }
  function weatherCodeLabel(code){
    code=Number(code);
    if(code===0) return '晴朗';
    if([1,2,3].includes(code)) return '多云';
    if([45,48].includes(code)) return '有雾';
    if((code>=51&&code<=67)||(code>=80&&code<=82)) return '有雨';
    if(code>=71&&code<=77) return '有雪';
    if(code>=95) return '雷雨';
    return '今日天气';
  }
  /* ── 拼音搜索(增强,字典加载失败自动降级为原有搜索) ── */
  /* ═══════════ pinyin-pro 懒加载 ═══════════
     它只在两处用得到：搜索的拼音索引、投影页的拼音标注。
     可是一直挂在首屏同步加载 —— gzip 138KB，是首屏最大的单块，
     而绝大多数人进来是点歌、看谱，根本不打字。

     改成三段式：
       ① 首屏不加载；
       ② 歌单载完后趁浏览器空闲在后台补上（用户真去搜时通常早就好了）；
       ③ 用户提前点了搜索框 / 进投影，立刻拉，不等空闲。
     加载完回填拼音索引，并按需重绘（作者头像的文件名也是靠拼音猜的）。
     拉不到就退化成「不支持拼音搜索」，其余功能照常。 */
  let _pyLoading=null;
  function ensurePinyinPro(){
    if(window.pinyinPro&&typeof window.pinyinPro.pinyin==='function') return Promise.resolve(true);
    if(_pyLoading) return _pyLoading;
    _pyLoading=new Promise(resolve=>{
      const el=document.createElement('script');
      /* 不带 ?v= —— SW 预缓存清单里它是按裸路径 './pinyin-pro.js' 存的，
         而 Cache API 是精确匹配，带查询串会整个绕过缓存，离线时拼音搜索就废了。
         版本更新靠 SW 的内容指纹换桶（旧桶 activate 时会删），不需要这个查询串。 */
      el.src=new URL('./pinyin-pro.js',document.baseURI).href;
      el.async=true;
      el.onload=()=>{ backfillPinyinIndex(); resolve(true); };
      el.onerror=()=>{ _pyLoading=null; resolve(false); };
      document.head.appendChild(el);
    });
    return _pyLoading;
  }
  /* 库到位后把之前建不出来的拼音索引补上。
     作者头像的 URL 也是拼音猜的，所以货架要跟着重绘一次；
     正在搜索的话再跑一遍 render，让刚补上的索引立刻生效。 */
  function backfillPinyinIndex(){
    if(!window.pinyinPro||!songs.length) return;
    songs.forEach(s=>Object.assign(s,buildPinyinIndex(s)));
    try{ renderHomePanels(); }catch(_){}
    if(query||root.dataset.view==='library') { try{ render(); }catch(_){} }
  }
  function schedulePinyinPreload(){
    const go=()=>ensurePinyinPro();
    if(typeof requestIdleCallback==='function') requestIdleCallback(go,{timeout:4000});
    else setTimeout(go,1500);
  }

  function buildPinyinIndex(song){
    try{
      const text=[song.title,song.artist,song.sub].filter(Boolean).join(' ');
      const syl=[];
      const all=cecpPinyinAll(text,'none');   // pinyin-pro 整句消歧(音乐→yinyue)；失败走旧字典
      if(all){
        for(const it of all){
          if(it.isZh&&it.pinyin)syl.push(it.pinyin);
          else if(/[a-z0-9]/i.test(it.origin))syl.push(it.origin.toLowerCase());
        }
      }else return {};   // pinyin-pro 没加载 -> 不建拼音索引（不再用旧字典兜底）
      if(!syl.length)return {};
      return {
        _pySyl:syl,
        _pyFull:syl.join(''),
        _pyInit:syl.map(s2=>s2.charAt(0)).join('')
      };
    }catch(_){return {};}
  }
  function pyPrefixMatch(syl,qn){
    const n=syl.length;
    function go(i,pos){
      if(pos>=qn.length)return true;
      if(i>=n)return false;
      const p=syl[i];
      const max=Math.min(p.length,qn.length-pos);
      for(let k=max;k>=1;k--){
        if(p.slice(0,k)===qn.slice(pos,pos+k)&&go(i+1,pos+k))return true;
      }
      return false;
    }
    for(let s2=0;s2<n;s2++){if(go(s2,0))return true;}
    return false;
  }
  function pyNearSubstring(hay,needle){
    // needle 与 hay 的某个子串编辑距离 ≤1(容忍打错/漏打/多打一个字母)
    const n=hay.length,m=needle.length;
    for(let st=0;st<n;st++){
      let i=st,j=0,err=0;
      while(j<m){
        if(i<n&&hay.charAt(i)===needle.charAt(j)){i++;j++;continue;}
        if(err)break;
        err=1;
        if(i<n&&i+1<=n&&hay.charAt(i+1)===needle.charAt(j)){i+=2;j++;continue;} // hay 多一个字符
        if(j+1<=m&&i<n&&hay.charAt(i)===needle.charAt(j+1)){i++;j+=2;continue;} // needle 多一个字符
        i++;j++; // 替换
      }
      if(j>=m)return true;
    }
    return false;
  }
  function pinyinQueryMatch(s,q){
    try{
      const qn=String(q||'').replace(/[^a-z0-9]/g,'');
      if(qn.length<2||!s._pyFull)return false;
      if(s._pyFull.includes(qn)||s._pyInit.includes(qn))return true;
      if(pyPrefixMatch(s._pySyl,qn))return true;
      if(qn.length>=4&&pyNearSubstring(s._pyFull,qn))return true;
      return false;
    }catch(_){return false;}
  }
  function enrichSong(song){
    const source=detectSongSource(song);
    const {album,albumYear}=parseAlbumInfo(Object.assign({},song,{source}));
    return Object.assign({},song,{
      source,
      album,
      albumYear,
      displayArtist:(song.artist||source||'未知来源').trim()
    },buildPinyinIndex(song));
  }
  function ensureNoIndexMeta(){
    [
      ['robots','noindex,nofollow'],
      ['googlebot','noindex,nofollow']
    ].forEach(([name,content])=>{
      let meta=document.head.querySelector(`meta[name="${name}"]`);
      if(!meta){
        meta=document.createElement('meta');
        meta.setAttribute('name',name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content',content);
    });
  }
  function hasInternalKey(){
    try{
      if(window.CECP_LIBAPP===true) return true;
      return new URLSearchParams(location.search).get('key')===INTERNAL_KEY;
    }catch(_){
      return false;
    }
  }
  function renderInternalOnlyNotice(){
    root.innerHTML=`
      <div id="ml-header">
        <div id="ml-nav">
          <div id="ml-brand">
            <span class="ml-brand-dot"><img src="${LOGO_SRC}" alt="橄榄树团契"></span>
            <span class="ml-brand-name">诗歌库</span>
          </div>
        </div>
        <div id="ml-hero">
          <h1 id="ml-title">诗歌库</h1>
          <div id="ml-subtitle">本诗歌库仅供 CECP 教会内部敬拜练习使用。请联系 YuEn 获取内部链接：微信 ${WECHAT}，Instagram @_yuen0129。</div>
        </div>
      </div>
      <div id="ml-empty" style="display:block">
        <div id="ml-empty-icon">♪</div>
        <div id="ml-empty-msg">请联系 YuEn 获取诗歌库内部链接</div>
        <div id="ml-empty-sub">微信：${WECHAT}　Instagram：@_yuen0129</div>
        <div style="margin-top:18px;font-size:14px;color:var(--text3);line-height:1.7;">本页面不会加载歌曲列表、歌词或音频资源。</div>
      </div>
    `;
  }
  function hasSongAudio(song){
    return !!(song&&song.mp3);
  }
  function getSongBpm(song){
    const raw=String(song?.bpm??'').trim();
    const match=raw.match(/\d+(?:\.\d+)?/);
    return match?Number(match[0]):NaN;
  }
  function hasRenderableScore(song){
    return !!(song&&Array.isArray(song.sections)&&song.sections.some(sec=>Array.isArray(sec.lines)&&sec.lines.length));
  }
  function normalizeScoreImages(song){
    return scorePageNormalizeImages(song,resolveMediaUrl);
  }
  let songStatesRaw=null,songStatesCache={};
  function getSongState(songId){
    return songId?(getAllSongStates()[songId]||{}):{};
  }
  function setSongState(songId,patch){
    if(!songId)return;
    try{
      const all=Object.assign({},getAllSongStates());
      all[songId]=Object.assign({},all[songId]||{},patch,{updatedAt:Date.now()});
      const raw=JSON.stringify(all);
      localStorage.setItem(SONG_STATE_KEY,raw);
      songStatesRaw=raw;songStatesCache=all;
    }catch(_){}
  }
  function getAllSongStates(){
    try{
      const raw=localStorage.getItem(SONG_STATE_KEY)||'{}';
      if(raw!==songStatesRaw){
        const parsed=JSON.parse(raw);
        songStatesCache=parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{};
        songStatesRaw=raw;
      }
      return songStatesCache;
    }catch(_){return {};}
  }
  function loadSearchHistory(){
    try{
      const arr=JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY)||'[]');
      return Array.isArray(arr)?arr.filter(Boolean).slice(0,8):[];
    }catch(_){
      return [];
    }
  }
  function saveSearchHistory(){
    try{ localStorage.setItem(SEARCH_HISTORY_KEY,JSON.stringify(searchHistory.slice(0,8))); }catch(_){}
  }
  function rememberSearchTerm(term){
    const t=cleanText(term);
    if(!t || t.length<1) return;
    searchHistory=[t].concat(searchHistory.filter(x=>x!==t)).slice(0,8);
    saveSearchHistory();
    renderSearchHistory();
  }
  function scheduleRememberSearch(term){
    clearTimeout(_searchHistoryTimer);
    if(!term) return;
    _searchHistoryTimer=setTimeout(()=>rememberSearchTerm(term),900);
  }
  function renderSearchHistory(){
    const box=$('ml-search-history');
    if(!box) return;
    if(!searchHistory.length){
      box.hidden=true;
      box.innerHTML='';
      return;
    }
    box.hidden=false;
    box.innerHTML=`
      <span>最近搜索</span>
      ${searchHistory.map(item=>`<button type="button" data-search="${esc(item)}">${esc(item)}</button>`).join('')}
      <button type="button" class="is-clear" data-clear-history="1">清空</button>
    `;
    box.querySelectorAll('[data-search]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        query=btn.dataset.search||'';
        const input=$('ml-search');
        if(input) input.value=query;
        intentFilter='全部';
        updateSearchControls();
        render();
      });
    });
    box.querySelector('[data-clear-history]')?.addEventListener('click',()=>{
      searchHistory=[];
      saveSearchHistory();
      renderSearchHistory();
    });
  }
  function updateSearchControls(){
    const clear=$('ml-search-clear');
    if(clear) clear.hidden=!query;
  }
  /* 卡片上显示的调是「移调后的当前调」，筛选也必须按同一个口径，
     否则会出现「筛 G 调，结果列表里那张卡明明写着 A」。 */
  function songEffectiveKey(song){
    const st=getSongState(song.id)||{};
    return cleanText(st.lastKey||song.origKey||'');
  }
  function toneOptions(){
    const m={};
    songs.forEach(s=>{ const k=songEffectiveKey(s); if(k) m[k]=(m[k]||0)+1; });
    const order=['C','C#','Db','D','D#','Eb','E','F','F#','Gb','G','G#','Ab','A','A#','Bb','B'];
    return Object.keys(m).sort((a,b)=>{
      const ia=order.indexOf(a), ib=order.indexOf(b);
      return (ia<0?99:ia)-(ib<0?99:ib) || a.localeCompare(b);
    }).map(k=>({key:k,count:m[k]}));
  }
  function filterByIntent(song){
    const item=QUICK_FILTERS.find(x=>x.id===intentFilter);
    return item ? item.match(song) : true;
  }
  function filterBySpeed(song){
    const item=SPEED_FILTERS.find(x=>x.id===speedFilter);
    return item ? item.match(song) : true;
  }
  function filterByEra(song){
    const item=ERA_FILTERS.find(x=>x.id===eraFilter);
    return item ? item.match(song) : true;
  }
  function dimCount(list,id){
    const item=list.find(x=>x.id===id);
    return item ? songs.filter(s=>item.match(s)).length : 0;
  }
  function quickFilterCount(id){
    const item=QUICK_FILTERS.find(x=>x.id===id);
    if(!item) return 0;
    return songs.filter(s=>item.match(s)).length;
  }
  /* 打开「全部专辑 / 全部作者」索引页。
     进索引页要把三个筛选全清掉：它列的是整个库的专辑/作者，
     留着上一次的筛选会让这一页少东西，而页面上又看不出为什么少。 */
  function openBrowse(mode){
    browseMode=(mode==='artists')?'artists':'albums';
    albumFilter='全部'; sourceFilter='全部'; intentFilter='全部'; toneFilter=[];
    speedFilter='全部'; eraFilter='全部';
    query=''; const input=$('ml-search'); if(input) input.value='';
    syncNavActive('library');
    setView('library');
    render();
    mlScroller().scrollTo({top:0,behavior:'smooth'});
  }

  function setIntentFilter(next,opts={}){
    browseMode='songs';   // 任何一次筛选都意味着回到歌曲列表
    intentFilter=next||'全部';
    /* resetSource 一并清专辑：这个开关的语义是「回到没有归属限定的状态」，
       只清作者不清专辑的话，点「全部/快歌/慢歌」会莫名其妙还被锁在某张专辑里。 */
    if(opts.resetSource){ sourceFilter='全部'; albumFilter='全部'; toneFilter=[]; speedFilter='全部'; eraFilter='全部'; }
    if(opts.clearQuery){
      query='';
      const input=$('ml-search');
      if(input) input.value='';
      updateSearchControls();
    }
    render();
    if(opts.scrollList){
      $('ml-list-stage')?.scrollIntoView({behavior:'smooth',block:'start'});
    }
  }
  /* ═══════════ 筛选：收进一个按钮 ═══════════
     原来「快慢/本堂/收藏」「作者」「调性」三排 chip 全平铺在列表上方，
     光作者就十来个，横向滚一长条 —— 东西越加越多，反而更难找。
     改成：一颗「筛选」按钮开抽屉，里面分组放全部条件；
     外面只留**已经选中**的那几个（可点掉），没选就只有一颗按钮。 */

  function activeFilterChips(){
    const out=[];
    if(intentFilter&&intentFilter!=='全部') out.push({kind:'intent',label:intentFilter});
    if(speedFilter&&speedFilter!=='全部') out.push({kind:'speed',label:speedFilter});
    if(eraFilter&&eraFilter!=='全部') out.push({kind:'era',label:eraFilter});
    if(sourceFilter&&sourceFilter!=='全部') out.push({kind:'source',label:sourceFilter});
    if(albumFilter&&albumFilter!=='全部') out.push({kind:'album',label:'专辑 · '+albumFilter});
    toneFilter.forEach(k=>out.push({kind:'tone',value:k,label:'调 '+k}));
    return out;
  }

  function renderQuickFilters(){
    const bar=$('ml-active-filters');
    const badge=$('ml-filter-badge');
    ensureAlbumFilterValid();
    const chips=activeFilterChips();
    if(badge){
      badge.textContent=String(chips.length);
      badge.hidden=chips.length===0;
    }
    $('ml-filter-open')?.classList.toggle('is-on',chips.length>0);
    if(!bar) return;
    bar.innerHTML=chips.map(c=>
      `<button class="ml-filter-chip ml-active-chip" type="button"
         data-drop-kind="${c.kind}" data-drop-value="${esc(c.value||'')}"
         aria-label="取消筛选：${esc(c.label)}"><span>${esc(c.label)}</span><strong aria-hidden="true">×</strong></button>`
    ).join('');
    bar.querySelectorAll('[data-drop-kind]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const k=btn.dataset.dropKind;
        if(k==='intent') intentFilter='全部';
        else if(k==='speed') speedFilter='全部';
        else if(k==='era') eraFilter='全部';
        else if(k==='source') sourceFilter='全部';
        else if(k==='album') albumFilter='全部';
        else if(k==='tone'){ const i=toneFilter.indexOf(btn.dataset.dropValue); if(i>=0) toneFilter.splice(i,1); }
        browseMode='songs';
        render();
      });
    });
    if(!$('ml-filter-drawer')?.hidden) renderFilterPanel();   // 面板开着就同步刷新
    renderSourceBarInline();
  }

  /* 「全部 + 作者」留在外面：这两个是最常用的入口，藏进抽屉反而多一次点击。
     其余条件（状态/速度/调性/年代/专辑）都在抽屉里。 */
  function renderSourceBarInline(){
    const bar=$('ml-source-bar-inline');
    if(!bar) return;
    const items=[{name:'全部',count:songs.length}].concat(getArtistFilterItems());
    if(items.length<=1){ bar.innerHTML=''; bar.hidden=true; return; }
    bar.hidden=false;
    /* 用和抽屉里同一个 .ml-fp-chip：上行名字、下行条数，等宽等高。
       外面原来是胶囊、宽度跟着名字走，跟抽屉里的方块对不上，看着是两套东西。 */
    bar.innerHTML=items.map(it=>{
      const on=(it.name==='全部'&&sourceFilter==='全部')||it.name===sourceFilter;
      return `<button class="ml-fp-chip ml-src-chip${on?' active':''}" type="button" data-src="${esc(it.name)}"
        aria-pressed="${on?'true':'false'}" title="${esc(it.name)}">
        <span class="ml-fp-chip-t">${esc(it.name)}</span>
        <span class="ml-fp-chip-n">${it.count}</span></button>`;
    }).join('');
    bar.querySelectorAll('[data-src]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const v=btn.dataset.src||'全部';
        sourceFilter=v;
        albumFilter='全部';
        if(v==='全部'){ /* 「全部」= 只清作者，其它条件留着（要全清有抽屉里的「全部清除」） */ }
        browseMode='songs';
        render();
      });
    });
  }

  /* 抽屉里的分组。类型和作者保持单选 —— 它们会切换列表的分组方式和标题口径，
     改成多选要连带改分组逻辑，收益不抵风险；调性做多选，因为「我们能弹 G 或 D」是真实需求。 */
  function renderFilterPanel(){
    const body=$('ml-filter-panel-body');
    if(!body) return;
    const sec=(title,inner,extra)=>
      `<div class="ml-fp-sec"><div class="ml-fp-sec-head"><span>${esc(title)}</span>${extra||''}</div>
        <div class="ml-fp-chips">${inner}</div></div>`;
    /* 所有 chip 一个模子：上行标签、下行计数，等宽等高居中。
       原来是胶囊 + 变宽，一排里字多的宽字少的窄，看着零散。 */
    const chip=(attr,val,label,count,on,hint,disabled)=>
      `<button class="ml-fp-chip${on?' active':''}" type="button" ${attr}="${esc(val)}"
        ${disabled?'disabled':''} aria-pressed="${on?'true':'false'}">
        <span class="ml-fp-chip-t">${esc(label)}</span>
        <span class="ml-fp-chip-n">${hint?esc(hint)+' · ':''}${count}</span>
      </button>`;

    const states=QUICK_FILTERS.map(it=>{
      const n=dimCount(QUICK_FILTERS,it.id);
      return chip('data-fp-intent',it.id,it.label,n,it.id===intentFilter,'',it.id!=='全部'&&n===0);
    }).join('');

    const speeds=SPEED_FILTERS.map(it=>{
      const n=dimCount(SPEED_FILTERS,it.id);
      return chip('data-fp-speed',it.id,it.label,n,it.id===speedFilter,it.hint,it.id!=='全部'&&n===0);
    }).join('');

    const tones=toneOptions().map(o=>
      chip('data-fp-tone',o.key,o.key,o.count,toneFilter.indexOf(o.key)>=0)).join('');

    const eras=ERA_FILTERS.map(it=>{
      const n=dimCount(ERA_FILTERS,it.id);
      return chip('data-fp-era',it.id,it.label,n,it.id===eraFilter,it.hint,it.id!=='全部'&&n===0);
    }).join('');

    /* 专辑：45 张平铺找起来累，所以**按作者分组**（跟「全部专辑」索引页一个逻辑）。
       已经选了作者的话就只剩那一组，标题里标出来，不再重复一遍小标签。 */
    const albumChip=g=>chip('data-fp-album',g.name,g.name,g.songs.length,g.name===albumFilter);
    const allChip=chip('data-fp-album','全部','全部',songs.length,albumFilter==='全部');
    let albumsHtml='';
    if(sourceFilter!=='全部'){
      const mine=allAlbumGroups().filter(g=>{
        const first=g.songs.find(x=>x.cover)||g.songs[0];
        return getArtistGroupName(first)===sourceFilter;
      });
      albumsHtml=`<div class="ml-fp-chips">${allChip}${mine.map(albumChip).join('')}</div>`;
    }else{
      const byArtist=new Map();
      allAlbumGroups().forEach(g=>{
        const first=g.songs.find(x=>x.cover)||g.songs[0];
        const a=getArtistGroupName(first);
        if(!byArtist.has(a)) byArtist.set(a,[]);
        byArtist.get(a).push(g);
      });
      const artistsSorted=[...byArtist.keys()].sort((x,y)=>{
        const ix=sourceSortIndex(x), iy=sourceSortIndex(y);
        return ix-iy || byArtist.get(y).length-byArtist.get(x).length || x.localeCompare(y,'zh-Hans-CN');
      });
      albumsHtml=`<div class="ml-fp-chips">${allChip}</div>`+
        artistsSorted.map(a=>
          `<div class="ml-fp-sub">${esc(a)}<small>${byArtist.get(a).length} 张</small></div>
           <div class="ml-fp-chips">${byArtist.get(a).map(albumChip).join('')}</div>`
        ).join('');
    }

    body.innerHTML=
      sec('作者',chip('data-fp-source','全部','全部',songs.length,sourceFilter==='全部')+getArtistFilterItems().map(it=>chip('data-fp-source',it.name,it.name,it.count,it.name===sourceFilter)).join(''))+
      sec('状态',states)+
      sec('速度',speeds)+
      sec('调性',tones,'<small>可多选</small>')+
      sec('年代',eras)+
      `<div class="ml-fp-sec"><div class="ml-fp-sec-head"><span>专辑</span>${
        sourceFilter!=='全部'?`<small>${esc(sourceFilter)}</small>`:'<small>按作者分组</small>'}</div>${albumsHtml}</div>`;

    const bind=(sel,fn)=>body.querySelectorAll(sel).forEach(b=>b.addEventListener('click',()=>{ fn(b); browseMode='songs'; render(); }));
    bind('[data-fp-source]',b=>{sourceFilter=b.dataset.fpSource||'全部';albumFilter='全部';});
    applyFilterItemSearch();
    bind('[data-fp-intent]',b=>{ intentFilter=b.dataset.fpIntent||'全部'; });
    bind('[data-fp-speed]', b=>{ speedFilter=b.dataset.fpSpeed||'全部'; });
    bind('[data-fp-era]',   b=>{ eraFilter=b.dataset.fpEra||'全部'; });
    bind('[data-fp-album]', b=>{ albumFilter=b.dataset.fpAlbum||'全部'; });
    bind('[data-fp-tone]',  b=>{ const k=b.dataset.fpTone, i=toneFilter.indexOf(k);
      if(i>=0) toneFilter.splice(i,1); else toneFilter.push(k); });
  }

  function filterMatchCount(){ return getFilteredSongs().length; }

  function applyFilterItemSearch(){
    const body=$('ml-filter-panel-body');
    if(!body)return;
    const q=_filterItemQuery.trim().toLowerCase();
    let visible=0;
    body.querySelectorAll('.ml-fp-sec').forEach(section=>{
      section.querySelectorAll('.ml-fp-chips').forEach(group=>{
        const sub=group.previousElementSibling;
        const artist=sub?.classList.contains('ml-fp-sub')?sub.textContent:'';
        let count=0;
        group.querySelectorAll('.ml-fp-chip').forEach(button=>{
          const label=button.querySelector('.ml-fp-chip-t')?.textContent||'';
          button.hidden=!!q&&!(label+' '+artist+' '+section.querySelector('.ml-fp-sec-head span')?.textContent).toLowerCase().includes(q);
          if(!button.hidden)count++;
        });
        group.hidden=!count;
        if(sub?.classList.contains('ml-fp-sub'))sub.hidden=!count;
        visible+=count;
      });
      section.hidden=![...section.querySelectorAll('.ml-fp-chip')].some(button=>!button.hidden);
    });
    const empty=$('ml-filter-search-empty');if(empty)empty.hidden=visible>0;
    $('ml-filter-search-clear').hidden=!_filterItemQuery;
  }
  $('ml-filter-search')?.addEventListener('input',event=>{
    _filterItemQuery=event.target.value;applyFilterItemSearch();
  });
  $('ml-filter-search-clear')?.addEventListener('click',()=>{
    _filterItemQuery='';$('ml-filter-search').value='';applyFilterItemSearch();$('ml-filter-search').focus();
  });

  let _fpCloseTimer=0;
  function setFilterPanelOpen(open){
    const dr=$('ml-filter-drawer');
    if(!dr) return;
    clearTimeout(_fpCloseTimer);
    $('ml-filter-open')?.setAttribute('aria-expanded',open?'true':'false');
    if(open){
      renderFilterPanel();
      updateFilterDoneLabel();
      dr.hidden=false;
      requestAnimationFrame(()=>requestAnimationFrame(()=>dr.classList.add('open')));
    }else{
      dr.classList.remove('open');
      _fpCloseTimer=setTimeout(()=>{ if(!dr.classList.contains('open')) dr.hidden=true; },320);
    }
  }
  function updateFilterDoneLabel(){
    const el=$('ml-filter-done-count');
    if(!el) return;
    const n=filterMatchCount();
    el.textContent=(activeFilterChips().length?`查看这 ${n} 首`:'显示全部');
  }

  /* 歌库重载后专辑可能已不存在（改名、删歌）。不校验的话会卡在一个永远 0 结果的筛选上。
     （这个函数上一版被我的区块替换误删了 —— renderQuickFilters 每次都在这里抛 ReferenceError。） */
  function ensureAlbumFilterValid(){
    if(albumFilter==='全部') return;
    if(!songs.some(s=>getAlbumGroupName(s)===albumFilter)) albumFilter='全部';
  }
  function getArtistFilterItems(){
    const counts=songs.reduce((acc,s)=>{
      const key=(s.displayArtist||s.source||s.artist||'').trim();
      if(!key||key==='其他') return acc;
      acc[key]=(acc[key]||0)+1;
      return acc;
    },{});
    if(sourceFilter!=='全部'&&!counts[sourceFilter]) sourceFilter='全部';
    return Object.keys(counts)
      .sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b,'zh-Hans-CN'))
      .map(name=>({name,count:counts[name]}));
  }
  function formatRelativeTime(ts){
    if(!ts) return '';
    const diff=Math.max(0,Date.now()-Number(ts));
    const min=Math.floor(diff/60000);
    if(min<1) return '刚刚';
    if(min<60) return min+' 分钟前';
    const hr=Math.floor(min/60);
    if(hr<24) return hr+' 小时前';
    const day=Math.floor(hr/24);
    if(day<8) return day+' 天前';
    try{return new Intl.DateTimeFormat(({zh:'zh-CN',it:'it-IT',en:'en-GB'})[window.CecpMusiclibI18n?.getLanguage()||'zh'],{month:'2-digit',day:'2-digit'}).format(new Date(Number(ts)));}catch(_){return '';}
  }
  function renderHomePanels(){
    const states=getAllSongStates();
    const heroCount=$('ml-hero-song-count');
    const favCount=$('ml-hero-fav-count');
    const serviceCount=$('ml-hero-service-count');
    if(heroCount) heroCount.textContent=String(songs.length||0);
    if(favCount) favCount.textContent=String(Object.values(states).filter(x=>x&&x.favorite).length);
    if(serviceCount) serviceCount.textContent=String(Object.values(states).filter(x=>x&&x.serviceUsed).length);

    const recentBox=$('ml-recent-list');
    if(recentBox){
      const recent=songs
        .map(song=>({song,state:states[song.id]||{},at:Math.max(Number(states[song.id]?.openedAt||0),Number(states[song.id]?.playedAt||0))}))
        .filter(item=>item.at)
        .sort((a,b)=>b.at-a.at)
        .slice(0,6);
      const tileSec=$('ml-tiles-sec');
      if(tileSec) tileSec.hidden=!recent.length;
      recentBox.innerHTML=recent.map(({song,state,at})=>`
        <button type="button" class="ml-tile" data-id="${song.id}">
          <span class="ml-tile-art">${song.cover?`<img src="${esc(song.cover)}" alt="" loading="lazy">`:'<span class="ml-art-fallback">♪</span>'}</span>
          <span class="ml-tile-copy">
            <span class="ml-tile-title">${esc(song.title||'未命名诗歌')}</span>
            <span class="ml-tile-meta">${state.lastKey?`上次 ${esc(state.lastKey)} 调`:formatRelativeTime(at)}</span>
          </span>
          ${hasSongAudio(song)?`<span class="ml-tile-play" data-play="${song.id}">${icon('play',14)}</span>`:''}
        </button>
      `).join('');
      recentBox.querySelectorAll('.ml-tile').forEach(btn=>{
        btn.addEventListener('click',e=>{
          const song=songs.find(s=>s.id===btn.dataset.id);
          if(!song) return;
          if(e.target.closest('[data-play]')){
            e.preventDefault();
            playSongNow(song);
            return;
          }
          openDetail(song);
        });
      });
    }

    renderHomeShelves(states);
    window.CecpMusiclibI18n?.apply($('ml-header'));
    _workspaceController?.refresh();
  }

  /* 货架卡片的接线：坏图兜底 + 各种 data-* 的点击。
     抽成函数是因为「全部专辑 / 全部作者」索引页用的是同一批卡片，
     两处各接一遍的话，以后加一种卡就会漏掉一处。 */
  function wireShelfCards(box){
    box.querySelectorAll('.ml-shelf-art img[data-art-initial]').forEach(img=>{
      const applyFallback=()=>{
        if(!img.parentElement) return;
        const next=img.dataset.artFallback;
        if(next){
          img.removeAttribute('data-art-fallback');
          img.src=next;
          return;
        }
        const span=document.createElement('span');
        span.className='ml-art-fallback';
        span.textContent=img.dataset.artInitial||'♪';
        img.parentElement.classList.remove('is-artist-logo');
        img.replaceWith(span);
      };
      img.addEventListener('error',applyFallback);
      if(img.complete&&img.naturalWidth===0) applyFallback();
    });

    box.querySelectorAll('.ml-shelf-art img:not([data-art-initial])').forEach(img=>{
      img.addEventListener('error',()=>{
        if(!img.parentElement) return;
        const span=document.createElement('span');
        span.className='ml-art-fallback';
        span.textContent='♪';
        img.replaceWith(span);
      },{once:true});
    });

    box.querySelectorAll('.ml-shelf').forEach(shelf=>{
      const head=shelf.querySelector('.ml-shelf-head');
      const row=shelf.querySelector('.ml-shelf-row');
      const more=head?.querySelector('.ml-shelf-more');
      if(!head||!row||!more||head.querySelector('.ml-shelf-head-actions')) return;
      const actions=document.createElement('div');
      actions.className='ml-shelf-head-actions';
      const nav=document.createElement('div');
      nav.className='ml-shelf-nav';
      nav.innerHTML=`<button class="ml-shelf-scroll-btn" type="button" data-shelf-dir="-1" aria-label="向左浏览">${icon('chevronLeft',15)}</button><button class="ml-shelf-scroll-btn" type="button" data-shelf-dir="1" aria-label="向右浏览">${icon('chevronRight',15)}</button>`;
      const prevBtn=nav.children[0],nextBtn=nav.children[1];
      const syncScrollBtns=()=>{
        const max=Math.max(0,row.scrollWidth-row.clientWidth);
        nav.hidden=max<=8;
        if(nav.hidden) return;
        prevBtn.disabled=row.scrollLeft<=4;
        nextBtn.disabled=row.scrollLeft>=max-4;
      };
      nav.addEventListener('click',e=>{
        const btn=e.target.closest('.ml-shelf-scroll-btn');
        if(!btn||btn.disabled) return;
        const dir=Number(btn.dataset.shelfDir)||1;
        const step=Math.max(240,Math.round(row.clientWidth*0.78));
        row.scrollBy({left:dir*step,behavior:'smooth'});
      });
      row.addEventListener('scroll',syncScrollBtns,{passive:true});
      window.addEventListener('resize',syncScrollBtns,{passive:true});
      requestAnimationFrame(syncScrollBtns);
      more.replaceWith(actions);
      actions.append(nav,more);
    });

    box.querySelectorAll('[data-shelf-filter]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        setView('library');
        setIntentFilter(btn.dataset.shelfFilter||'全部',{resetSource:true,scrollList:true});
      });
    });
    box.querySelectorAll('[data-nav]').forEach(btn=>{
      btn.addEventListener('click',()=>handleNav(btn.dataset.nav||'library'));
    });
    box.querySelectorAll('[data-browse]').forEach(btn=>{
      btn.addEventListener('click',()=>openBrowse(btn.dataset.browse||'albums'));
    });
    box.querySelectorAll('[data-source]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        browseMode='songs';
        sourceFilter=btn.dataset.source||'全部';
        albumFilter='全部';
        intentFilter='全部';
        setView('library');
        render();
        $('ml-list-stage')?.scrollIntoView({behavior:'smooth',block:'start'});
      });
    });
    box.querySelectorAll('[data-album]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        /* sourceFilter 归「全部」：专辑本来就锁定了作者，再叠一层作者筛选没有意义，
           而且会让筛选条上同时亮着两个条件，看不清是哪个在起作用。 */
        browseMode='songs';
        albumFilter=btn.dataset.album||'全部';
        sourceFilter='全部';
        intentFilter='全部';
        setView('library');
        render();
        $('ml-list-stage')?.scrollIntoView({behavior:'smooth',block:'start'});
      });
    });
    box.querySelectorAll('.ml-shelf-card[data-id]').forEach(btn=>{
      btn.addEventListener('click',e=>{
        const song=songs.find(s=>s.id===btn.dataset.id);
        if(!song) return;
        if(e.target.closest('[data-play]')){
          e.preventDefault();
          playSongNow(song);
          return;
        }
        openDetail(song);
      });
    });
  }

  /* 卡片构造抽出来，首页货架和「全部」网格共用同一份 —— 两处各写一遍的话，
     改了封面兜底或副标题格式就会有一处漏改。 */
  function artistCardHTML(item,logo,initial){
    return `<button class="ml-shelf-card is-round" type="button" data-source="${esc(item.name)}">
      <span class="ml-shelf-art${logo?' is-artist-logo':''}">${logo?`<img src="${esc(logo)}" alt="" data-art-initial="${initial}" loading="lazy">`:`<span class="ml-art-fallback">${initial}</span>`}</span>
      <span class="ml-shelf-title">${esc(item.name)}</span>
      <span class="ml-shelf-sub">${item.count} 首</span>
    </button>`;
  }
  function albumCardHTML(group,first,year){
    return `<button class="ml-shelf-card" type="button" data-album="${esc(group.name)}" data-album-source="${esc(getArtistGroupName(first))}">
      <span class="ml-shelf-art">${first.cover?`<img src="${esc(first.cover)}" alt="" loading="lazy">`:'<span class="ml-art-fallback">♪</span>'}</span>
      <span class="ml-shelf-title">${esc(group.name)}</span>
      <span class="ml-shelf-sub">${[year,group.songs.length+' 首'].filter(Boolean).join(' · ')}</span>
    </button>`;
  }
  /* 全部专辑（首页货架只取前 14 张，这里不截断）。排序与货架一致：先按年份新→旧，再按曲目多→少。 */
  function allAlbumGroups(){
    return groupSongsBy(songs.filter(s=>cleanText(s.album)),getAlbumGroupName)
      .filter(g=>g.name!=='单曲与其他')
      .sort((a,b)=>{
        const ay=Math.max(...a.songs.map(s=>Number(s.albumYear||0)));
        const by=Math.max(...b.songs.map(s=>Number(s.albumYear||0)));
        return by-ay||b.songs.length-a.songs.length;
      });
  }

  // 首页货架：收藏 / 本堂唱过 / 按作者 / 专辑。
  // 全部复用既有的 sourceFilter + intentFilter，点「查看全部」即切到诗歌库视图并带上筛选。
  function renderHomeShelves(states){
    const box=$('ml-shelves');
    if(!box) return;
    // 诗歌库/搜索视图下首页整块隐藏，跳过重建（搜索每敲一下都会走 render）
    if(root.dataset.view==='library') return;
    if(!songs.length){ box.innerHTML=''; return; }
    const st=states||getAllSongStates();
    const shelves=[];

    const favs=songs.filter(s=>st[s.id]&&st[s.id].favorite)
      .sort((a,b)=>Number(st[b.id]?.favoriteAt||0)-Number(st[a.id]?.favoriteAt||0));
    if(favs.length) shelves.push({key:'fav',title:'你的收藏',sub:favs.length+' 首',songs:favs,filter:'收藏'});

    const served=songs.filter(s=>st[s.id]&&st[s.id].serviceUsed)
      .sort((a,b)=>Number(st[b.id]?.serviceUsedAt||0)-Number(st[a.id]?.serviceUsedAt||0));
    if(served.length) shelves.push({key:'svc',title:'本堂唱过',sub:served.length+' 首',songs:served,filter:'本堂'});

    let html=shelves.map(shelf=>`
      <section class="ml-shelf" aria-label="${esc(shelf.title)}">
        <div class="ml-shelf-head">
          <h2>${esc(shelf.title)}</h2>
          <button class="ml-shelf-more" type="button" data-shelf-filter="${esc(shelf.filter)}"><span data-i18n="home.viewAll">查看全部</span> ${icon('chevronRight',15)}</button>
        </div>
        <div class="ml-shelf-row">${shelf.songs.slice(0,12).map(songCardHTML).join('')}</div>
      </section>
    `).join('');

    const artists=getArtistFilterItems().slice(0,14);
    if(artists.length){
      html+=`<section class="ml-shelf" aria-label="按作者">
        <div class="ml-shelf-head">
          <h2 data-i18n="home.artists">按作者 / 团队</h2>
          <button class="ml-shelf-more" type="button" data-browse="artists"><span data-i18n="home.allArtists">全部作者</span> ${icon('chevronRight',15)}</button>
        </div>
        <div class="ml-shelf-row">${artists.map(item=>{
          // 作者头像：artist/ 的 logo；缺图时保留名字首字。
          // 兜底逻辑在下面统一挂 error 监听（inline onerror + loading=lazy 不可靠）。
          const logo=artistLogoUrl(item.name);
          const initial=esc(Array.from(item.name)[0]||'♪');
          return artistCardHTML(item,logo,initial);
        }).join('')}</div>
      </section>`;
    }

    const albums=groupSongsBy(songs.filter(s=>cleanText(s.album)),getAlbumGroupName)
      .filter(g=>g.name!=='单曲与其他')
      .sort((a,b)=>{
        const ay=Math.max(...a.songs.map(s=>Number(s.albumYear||0)));
        const by=Math.max(...b.songs.map(s=>Number(s.albumYear||0)));
        return by-ay||b.songs.length-a.songs.length;
      })
      .slice(0,14);
    if(albums.length){
      html+=`<section class="ml-shelf" aria-label="专辑">
        <div class="ml-shelf-head">
          <h2>专辑</h2>
          <button class="ml-shelf-more" type="button" data-browse="albums"><span data-i18n="home.allAlbums">全部专辑</span> ${icon('chevronRight',15)}</button>
        </div>
        <div class="ml-shelf-row">${albums.map(group=>{
          const first=group.songs.find(s=>s.cover)||group.songs[0];
          const year=cleanText(first.albumYear);
          return albumCardHTML(group,first,year);
        }).join('')}</div>
      </section>`;
    }

    box.innerHTML=html;

    // 作者头像坏图兜底：换成该作者的歌曲封面，再不行换名字首字
    wireShelfCards(box);window.CecpMusiclibI18n?.apply(box);
  }

  function songCardHTML(song){
    const state=getSongState(song.id);
    const key=state.lastKey||song.origKey||'';
    return `<button class="ml-shelf-card" type="button" data-id="${song.id}">
      <span class="ml-shelf-art">
        ${song.cover?`<img src="${esc(song.cover)}" alt="" loading="lazy">`:'<span class="ml-art-fallback">♪</span>'}
        ${key?`<span class="ml-shelf-key">${esc(key)}</span>`:''}
        ${hasSongAudio(song)?`<span class="ml-shelf-play" data-play="${song.id}">${icon('play',15)}</span>`:''}
      </span>
      <span class="ml-shelf-title">${esc(song.title||'未命名诗歌')}</span>
      <span class="ml-shelf-sub">${esc(song.displayArtist||song.artist||song.source||'诗歌')}</span>
    </button>`;
  }
  function updateDetailStateButtons(song){
    if(!song) return;
    const state=getSongState(song.id);
    const fav=$('ml-detail-favorite');
    const svc=$('ml-detail-service');
    if(fav){
      fav.classList.toggle('is-active',!!state.favorite);
      fav.innerHTML=state.favorite?icon('heartFill',16):icon('heart',16);
      fav.setAttribute('aria-label',state.favorite?'取消收藏':'收藏诗歌');
    }
    if(svc){
      svc.classList.toggle('is-active',!!state.serviceUsed);
      svc.innerHTML=icon('check',16)+'<span>'+(state.serviceUsed?'已唱过':'本堂')+'</span>';
      svc.setAttribute('aria-label',state.serviceUsed?'取消本堂唱过':'标记本堂唱过');
    }
  }
  function toggleFavorite(song){
    if(!song) return;
    const state=getSongState(song.id);
    setSongState(song.id,{favorite:!state.favorite,favoriteAt:!state.favorite?Date.now():state.favoriteAt||0});
    showToast(!state.favorite?'已加入收藏':'已取消收藏');
    updateDetailStateButtons(song);
    render();
  }
  function toggleServiceUsed(song){
    if(!song) return;
    const state=getSongState(song.id);
    const next=!state.serviceUsed;
    setSongState(song.id,{
      serviceUsed:next,
      serviceUsedAt:next?Date.now():state.serviceUsedAt||0,
      serviceCount:next?(Number(state.serviceCount||0)+1):Number(state.serviceCount||0)
    });
    showToast(next?'已标记本堂唱过':'已取消本堂标记');
    updateDetailStateButtons(song);
    render();
  }
  let _dockSheetMode='',_dockReturnFocus=null;
  function syncDockSelection(){
    const mode=root.dataset.nav||'home';
    const more=$('ml-nav-more');
    if(more)more.classList.toggle('active',!!_dockSheetMode);
  }
  function syncDockUtilities(){
    const mode=getStoredTheme(),language=window.CecpMusiclibI18n?.getLanguage()||'zh';
    const theme=$('ml-dock-theme');
    if(theme){
      const name=uiText('theme.'+mode,mode==='system'?'跟随系统':mode==='light'?'浅色':'深色');
      theme.innerHTML=icon(mode==='system'?'system':mode==='light'?'sun':'theme')+'<span>'+esc(name)+'</span>'+icon('chevronRight',14);
      theme.setAttribute('aria-label',uiText('nav.theme','主题')+' · '+name);
    }
    root.querySelectorAll('.ml-language-code').forEach(el=>{el.textContent=language==='zh'?'cn':language;});
    root.querySelectorAll('[data-language]').forEach(el=>{
      el.setAttribute('aria-pressed',String(el.dataset.language===language));
      el.classList.toggle('is-selected',el.dataset.language===language);
    });
  }
  function setDockSheet(mode,restoreFocus=true){
    const sheet=$('ml-dock-sheet');if(!sheet)return;
    if(!mode){
      sheet.hidden=true;_dockSheetMode='';
      root.classList.remove('ml-dock-sheet-open');
      for(const id of ['ml-nav-more','ml-dock-language','ml-nav-language'])$(id)?.setAttribute('aria-expanded','false');
      syncDockSelection();
      if(restoreFocus&&_dockReturnFocus?.isConnected)_dockReturnFocus.focus({preventScroll:true});
      _dockReturnFocus=null;
      return;
    }
    if(!_dockSheetMode)_dockReturnFocus=document.activeElement;
    _dockSheetMode=mode;
    $('ml-dock-links').hidden=mode!=='more';
    $('ml-dock-languages').hidden=mode!=='language';
    const title=$('ml-dock-title');title.dataset.i18n=mode==='language'?'nav.language':'menu.title';
    title.textContent=uiText(title.dataset.i18n,mode==='language'?'语言':'更多');
    sheet.hidden=false;root.classList.add('ml-dock-sheet-open');
    for(const id of ['ml-nav-more','ml-dock-language','ml-nav-language'])$(id)?.setAttribute('aria-expanded',String(mode===(id==='ml-nav-more'?'more':'language')));
    syncDockSelection();syncDockUtilities();
    $('ml-dock-dialog').focus({preventScroll:true});
  }
  function initViewportLayout(){
    const nav=$('ml-nav'),chrome=$('ml-bottom-chrome'),player=$('ml-nowbar');
    let frame=null,last='',state=null;
    const sync=()=>{
      frame=null;
      const viewportHeight=window.innerHeight;
      const top=nav?Math.max(0,nav.getBoundingClientRect().bottom):0;
      const chromeDisplay=chrome?window.getComputedStyle(chrome).display:'none';
      const bottomElement=chromeDisplay!=='none'&&chromeDisplay!=='contents'?chrome:
        player?.classList.contains('is-visible')&&window.getComputedStyle(player).display!=='none'?player:null;
      const bottomRect=bottomElement?.getBoundingClientRect();
      const bottom=bottomRect?.height>0?Math.max(0,viewportHeight-bottomRect.top):0;
      state={viewportHeight,top,bottom,systemSafeArea:document.documentElement.classList.contains('ml-apple-standalone')};
      const signature=top+':'+bottom;
      if(signature===last)return;
      last=signature;
      root.style.setProperty('--ml-navh',top+'px');
      root.style.setProperty('--ml-bottom-occupied',bottom+'px');
    };
    const schedule=()=>{if(frame===null)frame=requestAnimationFrame(sync);};
    const resize=window.ResizeObserver?new ResizeObserver(schedule):null;
    for(const element of [nav,chrome,player])if(element)resize?.observe(element);
    const mutation=window.MutationObserver?new MutationObserver(schedule):null;
    for(const element of [root,player])if(element)mutation?.observe(element,{attributes:true,attributeFilter:['class']});
    for(const name of ['resize','orientationchange','pageshow'])window.addEventListener(name,schedule,{passive:true});
    window.visualViewport?.addEventListener('resize',schedule,{passive:true});
    const onVisibility=()=>{if(!document.hidden)schedule();};
    document.addEventListener('visibilitychange',onVisibility);
    sync();
    return {refresh:schedule,getState:()=>state?{...state}:null,destroy(){
      if(frame!==null)cancelAnimationFrame(frame);
      resize?.disconnect();mutation?.disconnect();
      for(const name of ['resize','orientationchange','pageshow'])window.removeEventListener(name,schedule);
      window.visualViewport?.removeEventListener('resize',schedule);
      document.removeEventListener('visibilitychange',onVisibility);
    }};
  }
  function initTouchDock(){
    $('ml-nav-more').addEventListener('click',()=>setDockSheet(_dockSheetMode==='more'?'':'more'));
    for(const id of ['ml-dock-language','ml-nav-language'])$(id)?.addEventListener('click',()=>setDockSheet(_dockSheetMode==='language'?'':'language'));
    $('ml-dock-theme').addEventListener('click',cycleMusicTheme);
    $('ml-dock-backdrop').addEventListener('click',()=>setDockSheet(''));
    $('ml-dock-close').addEventListener('click',()=>setDockSheet(''));
    $('ml-dock-projection').addEventListener('click',()=>{setDockSheet('');ensurePinyinPro();projOpenStudio();});
    root.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>{
      window.CecpMusiclibI18n?.setLanguage(button.dataset.language);setDockSheet('');
    }));
    $('ml-dock-dialog').addEventListener('keydown',event=>{
      if(event.key!=='Tab')return;
      const controls=[...$('ml-dock-dialog').querySelectorAll('button')].filter(el=>!el.closest('[hidden]')&&!el.disabled);
      const first=controls[0],last=controls.at(-1);
      if(event.shiftKey&&(document.activeElement===first||document.activeElement===$('ml-dock-dialog'))){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===$('ml-dock-dialog'))){event.preventDefault();first?.focus();}
    });
    window.addEventListener('cecp:languagechange',()=>{
      window.CecpMusiclibI18n?.apply(root);
      _workspaceController?.refresh();
      syncDockUtilities();applyMusicTheme(getStoredTheme());syncNavActive(root.dataset.nav);
      render();_mpRenderQueue();updateWorshipGreeting();
      window.CecpMusiclibI18n?.apply(root);
    });
    document.addEventListener('focusin',event=>{
      if(_dockSheetMode&&!$('ml-dock-dialog').contains(event.target))$('ml-dock-dialog').focus({preventScroll:true});
    });
    const touchLayout=window.matchMedia('(max-width:767.98px), (min-width:768px) and (max-width:1180px) and (orientation:portrait), (min-width:1181px) and (max-width:1400px) and (orientation:portrait) and (pointer:coarse), (max-width:1400px) and (max-height:599.98px) and (pointer:coarse)');
    touchLayout.addEventListener?.('change',()=>{if(_dockSheetMode)setDockSheet('');});
    syncDockUtilities();window.CecpMusiclibI18n?.apply(root);
  }
  function syncNavActive(mode){
    root.dataset.nav=mode||'home';
    root.querySelectorAll('#ml-side-nav [data-nav],#ml-bottom-nav [data-nav]').forEach(btn=>{
      const inDock=!!btn.closest?.('#ml-bottom-nav');
      const dockMode=['home','search'].includes(mode)?mode:'personal';
      const selected=btn.dataset.nav===(inDock?dockMode:(mode||'home'));
      btn.classList.toggle('active',selected);
      const label=btn.querySelector('[data-i18n]');if(label){btn.setAttribute('aria-label',uiText(label.dataset.i18n,label.textContent));btn.title=btn.getAttribute('aria-label');}
      if(selected) btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
    });
    syncDockSelection();
  }
  // 首页 / 诗歌库 两个视图共用同一份 DOM，只切换显示：
  // home 显示货架区，library 显示搜索 + 筛选 + 分组列表。功能全部保留，互不删减。
  function setView(view){
    const next=view==='library'?'library':'home';
    if(root.dataset.view===next) return;
    root.dataset.view=next;
    if($('ml-user-playlists'))$('ml-user-playlists').hidden=true;
    if(next==='home') renderHomePanels();
  }
  function handleNav(mode){
    if(_dockSheetMode){
      setDockSheet('',false);
      const dockMode=['home','search'].includes(mode)?mode:'personal';
      const target=root.querySelector('#ml-bottom-nav [data-nav="'+dockMode+'"]');
      target?.focus({preventScroll:true});
    }
    if(mode==='personal'){_workspaceController?.open();return;}
    if(mode==='tools'){
      _toolsController?.open(document.activeElement);
      return;
    }
    browseMode='songs';   // 走导航就是离开索引页
    if(mode==='search'){
      syncNavActive('search');
      setView('library');
      mlScroller().scrollTo({top:0,behavior:'smooth'});
      setTimeout(()=>{$('ml-search')?.focus();},120);
      return;
    }
    if(mode==='favorites'){
      syncNavActive('favorites');
      setView('library');
      setIntentFilter('收藏',{clearQuery:true,resetSource:true,scrollList:true});
      return;
    }
    if(mode==='service'){
      syncNavActive('library');
      setView('library');
      setIntentFilter('全部',{resetSource:true,scrollList:true});
      return;
    }
    if(mode==='playlist'){
      _mpSetPlaylistOpen(true);
      return;
    }
    if(mode==='settings'){
      cycleMusicTheme();
      return;
    }
    const toLibrary=mode==='library';
    syncNavActive(toLibrary?'library':'home');
    setView(toLibrary?'library':'home');
    mlScroller().scrollTo({top:0,behavior:toLibrary?'auto':'smooth'});
    setIntentFilter('全部',{clearQuery:!toLibrary,resetSource:!toLibrary,scrollList:false});
  }
  function hi(t,q){
    if(!q||!t)return t||'';
    return t.replace(new RegExp(`(${escapeRegExp(q)})`,'gi'),'<mark class="ml-highlight">$1</mark>');
  }
  function renderSourceBar(){
    const bar=$('ml-source-bar');
    if(!bar) return;
    bar.hidden=true;
    bar.innerHTML='';
  }

  /* 「全部专辑 / 全部作者」索引页：把货架那排卡片摊成一个换行网格。
     卡片、点击行为、坏图兜底全部复用货架那一套 —— 点一张专辑照样走 albumFilter。 */
  /* ═══════════ 浏览状态进 URL ═══════════
     以前只有 ?song= 能深链：「专辑=我能给你什么」「快歌」「搜了什么」都分享不出去，
     刷新也全丢。这里把视图/专辑/作者/快捷筛选/搜索词/索引页一并写进查询串。

     用 replaceState 不用 pushState —— 每敲一个字都进历史的话，
     返回键要按几十下才退得出这一页。歌曲详情仍用 pushState（那是真正"进了一层"）。
     buildSongUrl 只动 song 这一个参数，两者互不干扰。 */
  /* 进页面那一刻的查询串快照。
     必须快照 —— 首屏的 render() 会调 syncBrowseUrl 把当时的（默认）状态写回 URL，
     等轮到 applyUrlState 去读时，?album=... 早被覆盖没了。
     _urlStateApplied 这道闸同理：还原完成之前，一律不许回写。 */
  const _urlAtLoad=(function(){ try{ return new URLSearchParams(location.search); }catch(_){ return new URLSearchParams(); } })();
  let _urlStateApplied=false;

  function syncBrowseUrl(){
    if(!_urlStateApplied) return;
    try{
      const u=new URL(location.href);
      const set=(k,v)=>{ if(v&&v!=='全部') u.searchParams.set(k,v); else u.searchParams.delete(k); };
      set('view', ['library','playlists'].includes(root.dataset.view)?root.dataset.view:'');
      set('playlist',root.dataset.view==='playlists'?(_workspaceController?.getSelectedId?.()||''):'');
      set('album', albumFilter);
      set('artist', sourceFilter);
      set('filter', intentFilter);
      set('q', query);
      set('browse', browseMode!=='songs'?browseMode:'');
      /* 参数名用 tone 不用 key —— key 被入口门禁 (?key=cecp2026) 占着，
         覆盖它会把人直接踢回 cecp.it。 */
      set('tone', toneFilter.length?toneFilter.join(','):'');
      set('speed', speedFilter);
      set('era', eraFilter);
      const next=u.toString();
      if(next!==location.href) history.replaceState(history.state||null,'',next);
    }catch(_){}
  }
  /* 进来时按 URL 还原。返回 true 表示 URL 里确实带了浏览状态。 */
  function applyUrlState(){
    _urlStateApplied=true;          // 无论有没有状态，从这里起允许回写 URL
    try{
      const p=_urlAtLoad;
      const q0=p.get('q')||'';
      const album=p.get('album')||'全部';
      const artist=p.get('artist')||'全部';
      const filter=p.get('filter')||'全部';
      const browse=p.get('browse')||'';
      const view=p.get('view')||'';
      if(view==='playlists'){_workspaceController?.open(p.get('playlist')||'');return true;}
      const tone=(p.get('tone')||'').split(',').map(x=>x.trim()).filter(Boolean);
      const sp=p.get('speed')||'全部', er=p.get('era')||'全部';
      if(!q0&&album==='全部'&&artist==='全部'&&filter==='全部'&&!browse&&!view&&!tone.length&&sp==='全部'&&er==='全部') return false;
      toneFilter=tone;
      speedFilter=p.get('speed')||'全部';
      eraFilter=p.get('era')||'全部';
      query=q0;
      const input=$('ml-search'); if(input) input.value=q0;
      albumFilter=album; sourceFilter=artist; intentFilter=filter;
      browseMode=(browse==='albums'||browse==='artists')?browse:'songs';
      setView('library');
      syncNavActive(q0?'search':'library');
      updateSearchControls();
      return true;                  // 只定状态，画面交给调用方后面那次 render
    }catch(_){ return false; }
  }

  function renderBrowseIndex(){
    const list=$('ml-list'),empty=$('ml-empty');
    const isAlbums=browseMode==='albums';
    empty.style.display='none';
    $('ml-list-stage').style.display='';
    /* 索引页列的是专辑/作者，不是歌，快慢歌与作者 chip 在这儿没有意义 */
    const fs=$('ml-filter-section'); if(fs) fs.style.display='none';
    delete list.dataset.groupMode;
    list.classList.add('is-browse');
    list.classList.toggle('is-browse-round',!isAlbums);

    const lbl=root.querySelector('#ml-list-head .ml-section-label');

    if(isAlbums){
      /* 专辑按作者分组，跟诗歌库列歌的结构完全一致（.ml-group + .ml-group-head + .ml-group-grid），
         只是格子里装的是专辑卡不是歌曲卡。作者排序也沿用诗歌库那套 sourceSortIndex。 */
      const byArtist=new Map();
      allAlbumGroups().forEach(g=>{
        const first=g.songs.find(x=>x.cover)||g.songs[0];
        const artist=getArtistGroupName(first);
        if(!byArtist.has(artist)) byArtist.set(artist,[]);
        byArtist.get(artist).push(g);
      });
      const artists=[...byArtist.keys()].sort((a,b)=>{
        const ai=sourceSortIndex(a),bi=sourceSortIndex(b);
        if(ai!==bi) return ai-bi;
        const an=byArtist.get(a).length,bn=byArtist.get(b).length;
        if(an!==bn) return bn-an;
        return a.localeCompare(b,'zh-Hans-CN');
      });
      let total=0;
      const html=artists.map(name=>{
        const albums=byArtist.get(name);
        total+=albums.length;
        const songsOfArtist=songs.filter(x=>getArtistGroupName(x)===name);
        const cards=albums.map(g=>{
          const first=g.songs.find(x=>x.cover)||g.songs[0];
          return albumCardHTML(g,first,cleanText(first.albumYear));
        }).join('');
        return `<section class="ml-group ml-group--artist" data-group="${esc(name)}">
          <div class="ml-group-head">
            <div class="ml-group-head-main">
              ${groupCoverHTML({name,songs:songsOfArtist},'artist')}
              <div class="ml-group-copy">
                <div class="ml-group-kicker">作者</div>
                <h3 class="ml-group-title">${esc(name)}</h3>
                <div class="ml-group-subtitle">作者 / 团队</div>
              </div>
            </div>
            <span class="ml-group-count">${albums.length} 张专辑</span>
          </div>
          <div class="ml-group-grid">${cards}</div>
        </section>`;
      }).join('');
      list.classList.add('is-grouped');
      if(lbl){lbl.dataset.i18n='home.albums';lbl.textContent=uiText('home.albums','专辑');}
      $('ml-result-count').textContent=`${total} 张专辑 · ${artists.length} 位作者`;
      list.innerHTML=html;
    }else{
      /* 作者索引本身就是按作者列的，再分一层没有意义，铺平即可 */
      const items=getArtistFilterItems();
      list.classList.remove('is-grouped');
      if(lbl) lbl.textContent='作者 / 团队';
      $('ml-result-count').textContent=`${items.length} 位作者 / 团队`;
      list.innerHTML=items.map(item=>{
        const logo=artistLogoUrl(item.name);
        const initial=esc(Array.from(item.name)[0]||'♪');
        return artistCardHTML(item,logo,initial);
      }).join('');
    }
    wireShelfCards(list);
  }

  // One listener survives list refreshes, replacing six closures per song per render.
  $('ml-list').addEventListener('click',event=>{
    const card=event.target.closest('.ml-song-card');
    if(!card||!$('ml-list').contains(card))return;
    const song=songs.find(item=>item.id===card.dataset.id);
    if(!song)return;
    const action=event.target.closest('.ml-card-favorite,.ml-card-service,.ml-card-share,.ml-card-play,.ml-card-queue,.ml-card-save');
    if(action){
      event.preventDefault();event.stopPropagation();
      if(action.classList.contains('ml-card-save'))_workspaceController?.saveSong(song);
      else if(action.classList.contains('ml-card-favorite'))toggleFavorite(song);
      else if(action.classList.contains('ml-card-service'))toggleServiceUsed(song);
      else if(action.classList.contains('ml-card-share'))shareSong(song);
      else if(hasSongAudio(song)){
        if(action.classList.contains('ml-card-play'))playSongNow(song);
        else addSongToPlaylist(song);
      }
    }else openDetail(song);
  });
  function render(){
    if(root.dataset.view==='playlists'){_workspaceController?.refresh();syncBrowseUrl();return;}
    const list=$('ml-list'),empty=$('ml-empty'),q=query.toLowerCase();
    renderSourceBar();
    renderQuickFilters();
    if(root.dataset.view!=='library')renderHomePanels();
    updateSearchControls();
    if(browseMode!=='songs'){ renderBrowseIndex(); observeRevealItems(); syncBrowseUrl(); return; }
    const filtered=getFilteredSongs();
    if(!filtered.length){
      $('ml-result-count').textContent=q
        ? uiText('search.results','找到 {count} 首相关诗歌',{count:0})
        : sourceFilter==='全部'
          ? `${intentFilter==='全部'?'全部':intentFilter} · 0 首`
          : `${sourceFilter} · ${intentFilter==='全部'?'全部':intentFilter} · 0 首`;
      list.innerHTML='';$('ml-query-text').textContent=query;empty.style.display='block';
      list.classList.remove('is-browse','is-browse-round');
      list.classList.remove('is-grouped');
      $('ml-list-stage').style.display='none';
    }else{
      empty.style.display='none';
      $('ml-list-stage').style.display='';
      const fsBack=$('ml-filter-section'); if(fsBack) fsBack.style.display='';
      list.classList.remove('is-browse','is-browse-round');
      list.classList.remove('is-grouped');
      if(q){
        $('ml-result-count').textContent=uiText('search.results','找到 {count} 首相关诗歌',{count:filtered.length});
      }else if(albumFilter!=='全部'){
        $('ml-result-count').textContent=`${albumFilter} · ${filtered.length} 首`;
        /* 列表左上那枚静态小标签写死「全部诗歌」，筛到一张专辑时它就成了假话 */
        const lbl=root.querySelector('#ml-list-head .ml-section-label');
        if(lbl){lbl.dataset.i18n='home.albums';lbl.textContent=uiText('home.albums','专辑');}
      }else if(sourceFilter!=='全部'){
        $('ml-result-count').textContent=`${sourceFilter}${intentFilter==='全部'?'':' · '+intentFilter} · ${filtered.length} 首`;
      }else{
        $('ml-result-count').textContent=`${uiText('playlists.songCount','{count} 首诗歌',{count:filtered.length})}`;
      }
      if(albumFilter==='全部'){
        const lbl=root.querySelector('#ml-list-head .ml-section-label');
        if(lbl){lbl.dataset.i18n='home.allSongs';lbl.textContent=uiText('home.allSongs','全部诗歌');}
      }
      const shouldGroup=!q&&albumFilter==='全部';   // 只剩一张专辑时分组头纯属重复
      if(shouldGroup){
        list.classList.add('is-grouped');
        list.dataset.groupMode=sourceFilter!=='全部'?'album':'artist';
        list.innerHTML=renderGroupedSongList(filtered,q)+(filtered.length?'<div id="ml-list-end"></div>':'');
      }else{
        list.classList.remove('is-grouped');
        delete list.dataset.groupMode;
        list.innerHTML=filtered.map(s=>cardHTML(s,q)).join('')+'<div id="ml-list-end"></div>';
      }
      _mpRenderQueue();

    }
    observeRevealItems();
    syncBrowseUrl();
    updateFilterDoneLabel();
    window.CecpMusiclibI18n?.apply(root);
    _workspaceController?.refresh();
  }

  function getArtistGroupName(song){
    return cleanText(song.displayArtist||song.source||song.artist)||'其他';
  }
  function getAlbumGroupName(song){
    return cleanText(song.album)||'单曲与其他';
  }
  function sourceSortIndex(name){
    const idx=SOURCE_RULES.findIndex(rule=>rule.name===name);
    return idx<0?999:idx;
  }
  function sortSongsForGroup(items){
    return items.slice().sort((a,b)=>{
      const yearA=Number(a.albumYear||0),yearB=Number(b.albumYear||0);
      if(yearA!==yearB) return yearB-yearA;
      return String(a.title||'').localeCompare(String(b.title||''),'zh-Hans-CN',{numeric:true});
    });
  }
  function groupSongsBy(items,keyFn){
    const map=new Map();
    items.forEach(song=>{
      const key=keyFn(song);
      if(!map.has(key)) map.set(key,[]);
      map.get(key).push(song);
    });
    return Array.from(map.entries()).map(([name,groupSongs])=>({name,songs:sortSongsForGroup(groupSongs)}));
  }
  function groupCoverHTML(group,mode){
    const first=group.songs.find(song=>song.cover)||group.songs[0];
    if(mode==='album'&&first&&first.cover){
      return `<div class="ml-group-cover"><img src="${esc(first.cover)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='♪'"></div>`;
    }
    const label=cleanText(group.name);
    const initial=(label&&label!=='单曲与其他')?Array.from(label)[0]:'♪';
    const logo=mode==='artist'?artistLogoUrl(label):'';
    if(logo){
      return `<div class="ml-group-cover is-artist-logo" aria-hidden="true"><img src="${esc(logo)}" alt="" loading="lazy" data-art-initial="${esc(initial)}" onerror="if(this.parentElement){this.parentElement.classList.replace('is-artist-logo','is-letter');this.parentElement.textContent=this.dataset.artInitial}"></div>`;
    }
    return `<div class="ml-group-cover is-letter" aria-hidden="true">${esc(initial)}</div>`;
  }
  function renderGroupedSongList(items,q){
    const mode=sourceFilter!=='全部'?'album':'artist';
    let groups=groupSongsBy(items,mode==='album'?getAlbumGroupName:getArtistGroupName);
    if(mode==='artist'){
      groups.sort((a,b)=>{
        const ai=sourceSortIndex(a.name),bi=sourceSortIndex(b.name);
        if(ai!==bi) return ai-bi;
        if(a.songs.length!==b.songs.length) return b.songs.length-a.songs.length;
        return a.name.localeCompare(b.name,'zh-Hans-CN');
      });
    }else{
      groups.sort((a,b)=>{
        const ay=Math.max(...a.songs.map(s=>Number(s.albumYear||0))),by=Math.max(...b.songs.map(s=>Number(s.albumYear||0)));
        if(ay!==by) return by-ay;
        if(a.name==='单曲与其他') return 1;
        if(b.name==='单曲与其他') return -1;
        return a.name.localeCompare(b.name,'zh-Hans-CN',{numeric:true});
      });
    }
    return groups.map(group=>{
      const years=Array.from(new Set(group.songs.map(s=>cleanText(s.albumYear)).filter(Boolean))).sort((a,b)=>Number(b)-Number(a));
      const subtitle=mode==='album'
        ? [sourceFilter,years[0]||''].filter(Boolean).join(' · ')
        : '作者 / 团队';
      return `<section class="ml-group ml-group--${mode}" data-group="${esc(group.name)}">
        <div class="ml-group-head">
          <div class="ml-group-head-main">
            ${groupCoverHTML(group,mode)}
            <div class="ml-group-copy">
              <div class="ml-group-kicker">${mode==='album'?'专辑':'作者'}</div>
              <h3 class="ml-group-title">${esc(group.name)}</h3>
              <div class="ml-group-subtitle">${esc(subtitle)}</div>
            </div>
          </div>
          <span class="ml-group-count">${group.songs.length} 首</span>
        </div>
        <div class="ml-group-grid">${group.songs.map(song=>cardHTML(song,q)).join('')}</div>
      </section>`;
    }).join('');
  }

  function cardHTML(s,q){
    const state=getSongState(s.id);
    const cover=s.cover
      ?`<img class="ml-cover" src="${s.cover}" loading="lazy" onerror="this.outerHTML='<div class=\\'ml-cover-placeholder\\'>♪</div>'">`
      :`<div class="ml-cover-placeholder">封面</div>`;
    const overline=getSongCardOverline(s);
    const meta=getSongCardMeta(s);
    let lyricHint='';
    if(q&&hasLyricMatch(s,q)){
      const needle=String(q).toLowerCase().replace(/[\s，。、；：？！…—―～·,.!?;:]/g,'');
      const verse=_lyricSearchCache.get(s)?.find(text=>text.includes(needle));
      if(verse){
        const start=Math.max(0,verse.indexOf(needle)-10);
        const excerpt=(start?'…':'')+verse.slice(start,start+Math.max(36,needle.length+20))+(verse.length>start+Math.max(36,needle.length+20)?'…':'');
        lyricHint='<div class="ml-song-lyric-match">歌词 · '+hi(esc(excerpt),esc(needle))+'</div>';
      }
    }
    const primaryTags=[
      s.origKey?`<span class="ml-song-tag is-key">${s.origKey}</span>`:'',
      s.timeSign?`<span class="ml-song-tag">${s.timeSign}</span>`:'',
      s.bpm?`<span class="ml-song-tag">${s.bpm}</span>`:''
    ].filter(Boolean).join('');
    const secondaryTags=[
      hasSongAudio(s)?`<span class="ml-song-tag is-audio">音频</span>`:'',
      state.serviceUsed?`<span class="ml-song-tag is-service">本堂</span>`:'',
      state.favorite?`<span class="ml-song-tag is-fav">收藏</span>`:''
    ].filter(Boolean).join('');
    return`<div class="ml-song-card ml-reveal" data-id="${s.id}">
      <div class="ml-card-art">${cover}</div>
      <div class="ml-card-body">
        <div class="ml-song-overline">${hi(overline,q)}</div>
        <div class="ml-song-title">${hi(s.title,q)}</div>
        <div class="ml-song-meta">${hi(meta||'收录歌词、简谱与练习资料',q)}</div>
        ${lyricHint}
        <div class="ml-song-tags">
          <div class="ml-song-tags-row ml-song-tags-primary">${primaryTags}</div>
          <div class="ml-song-tags-row ml-song-tags-secondary${secondaryTags?'':' is-empty'}">${secondaryTags}</div>
        </div>
      </div>
      <div class="ml-card-actions" aria-label="诗歌快捷操作">
        <button class="ml-card-play" type="button" ${hasSongAudio(s)?'':'disabled'} aria-label="播放">${icon('play',15)}<span>播放</span></button>
        <button class="ml-card-queue" type="button" ${hasSongAudio(s)?'':'disabled'} aria-label="添加到播放列表">${icon('queue',15)}</button>
        <button class="ml-card-save" type="button" data-i18n-label="playlists.saveSong" aria-label="保存到歌单">${icon('plus',15)}</button>
        <button class="ml-card-share" type="button" aria-label="更多 / 分享">${icon('more',15)}</button>
        <button class="ml-card-favorite${state.favorite?' is-active':''}" type="button" aria-label="${state.favorite?'取消收藏':'收藏'}">${state.favorite?icon('heartFill',14):icon('heart',14)}</button>
      </div>
    </div>`;
  }

  function _div(cls){const d=document.createElement('div');d.className=cls;return d;}

  function getVoltaStartLabel(nStr){
    if(!nStr) return '';
    var m=nStr.match(/\[v:([^\]\s]+)\]/);
    if(m&&m[1]) return m[1];
    if(nStr.indexOf('[v1')>=0) return '1';
    if(nStr.indexOf('[v2')>=0) return '2';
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
    const m=String(sig||'').trim().replace(/\s+/g,'').replace(/\uFF0F/g,'/').match(/^(\d{1,2})\/(\d{1,2})$/);
    return m?(m[1]+'/'+m[2]):'';
  }
  function extractInlineTimeSignToken(tok){
    const m=String(tok||'').trim().match(/^\[(?:ts|timesign|meter):([^\]]+)\]$/i);
    return m?normalizeTimeSignValue(m[1]):'';
  }
  function getSegInlineTimeSign(seg){
    if(!seg)return '';
    return normalizeTimeSignValue(seg.timeSign||seg.ts||seg.meter||'');
  }
  /* 小节线的尺寸原本是写死 px 的内联样式 -> 简谱放大时它纹丝不动("｜不会跟着变大")。
     内联样式一样能读 CSS 变量, 所以全部乘 var(--pl-n,1); 默认 1 时与原来完全一致(移调页零影响)。 */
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
    const S=n=>'calc('+n+'px * var(--pl-n,1))'; // 跟着简谱倍率缩放
    const o=document.createElement('span');o.className='jp-bar';
    o.style.cssText='display:inline-flex;flex-direction:column;align-items:flex-start;vertical-align:bottom;';
    const top=document.createElement('span');top.className='jp-bar-top';top.style.height=S(12);o.appendChild(top);
    const mid=document.createElement('span');mid.className='jp-bar-mid';mid.style.cssText='display:inline-flex;align-items:stretch;height:'+S(26)+';';
    function thin(){const l=document.createElement('span');l.className='jp-bar-stroke';l.style.cssText='width:'+S(1.5)+';background:currentColor;flex-shrink:0;';return l;}
    function thick(){const l=document.createElement('span');l.className='jp-bar-stroke';l.style.cssText='width:'+S(3.5)+';background:currentColor;flex-shrink:0;';return l;}
    function gap(px){const g=document.createElement('span');g.style.cssText='width:'+S(px)+';flex-shrink:0;';return g;}
    function dots(){const d=document.createElement('span');d.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:'+S(4)+';width:'+S(6)+';flex-shrink:0;';const d1=document.createElement('span');d1.style.cssText='width:'+S(3)+';height:'+S(3)+';border-radius:50%;background:currentColor;';const d2=document.createElement('span');d2.style.cssText='width:'+S(3)+';height:'+S(3)+';border-radius:50%;background:currentColor;';d.appendChild(d1);d.appendChild(d2);return d;}
    if(bar==='|'){mid.appendChild(thin());}
    else if(bar==='||'){mid.appendChild(thin());mid.appendChild(gap(2));mid.appendChild(thin());}
    else if(bar==='||/'||bar==='|]'){mid.appendChild(thin());mid.appendChild(gap(2));mid.appendChild(thick());}
    else if(bar==='|:'){mid.appendChild(thick());mid.appendChild(gap(1.5));mid.appendChild(thin());mid.appendChild(gap(3));mid.appendChild(dots());}
    else if(bar===':|'){mid.appendChild(dots());mid.appendChild(gap(3));mid.appendChild(thin());mid.appendChild(gap(1.5));mid.appendChild(thick());}
    else if(bar==='|:|'){mid.appendChild(dots());mid.appendChild(gap(3));mid.appendChild(thin());mid.appendChild(gap(1.5));mid.appendChild(thick());mid.appendChild(gap(2));mid.appendChild(thick());mid.appendChild(gap(1.5));mid.appendChild(thin());mid.appendChild(gap(3));mid.appendChild(dots());}
    else if(nav==='coda'||nav==='segno'){mid.appendChild(thin());}
    o.appendChild(mid);
    const bot=document.createElement('span');bot.className='jp-bar-bot';bot.style.height=S(16);o.appendChild(bot);
    // 导航记号：Coda/Segno = 记号立于竖线上方；Fine/D.C./D.S. = 双线下方斜体标签
    if(nav==='coda'||nav==='segno'){
      top.style.cssText='display:flex;align-items:flex-end;justify-content:center;height:'+S(22)+';line-height:1;';
      if(nav==='coda'){
        var z=S(18);
        top.innerHTML='<svg viewBox="0 0 26 30" width="'+z+'" height="'+z+'" style="display:block;overflow:visible"><ellipse cx="13" cy="15" rx="6.4" ry="9.4" fill="none" stroke="currentColor" stroke-width="1.7"/><line x1="13" y1="2.6" x2="13" y2="27.4" stroke="currentColor" stroke-width="1.7"/><line x1="2.6" y1="15" x2="23.4" y2="15" stroke="currentColor" stroke-width="1.7"/></svg>';
      }else{ top.innerHTML='<svg viewBox="4 -759 546 786" width="'+S(10)+'" height="'+S(14)+'" style="display:block;overflow:visible"><path transform="scale(1,-1)" d="M135 665C141 665 148 663 151 652L153 645C160 618 175 559 226 559C267 559 295 583 295 626C295 641 292 657 287 673C271 719 204 736 153 736C83 736 4 650 4 551C4 527 9 502 20 477C52 404 197 315 205 312C209 310 211 308 211 304C211 300 209 295 205 288C198 274 54 15 54 15C52 11 51 6 51 2C51 -14 63 -27 79 -27C89 -27 99 -21 104 -12C104 -12 259 268 262 274C262 273 270 279 274 279C289 276 489 217 489 122C489 83 465 57 431 52L428 51C407 51 390 65 390 96V107C390 145 365 173 337 173C333 173 329 172 325 171C288 162 254 146 254 106C254 45 316 -8 375 -8C388 -8 402 -6 417 -1C497 26 550 91 550 174C550 183 549 193 548 203C533 313 375 402 363 408C351 415 346 419 346 424C346 426 347 428 348 430C353 438 508 717 508 717C511 722 512 726 512 731C512 747 499 759 484 759C474 759 464 754 459 745C459 745 300 458 294 449C291 444 289 441 285 441C282 441 279 442 275 444C266 447 115 505 89 550C83 561 75 582 75 603C75 630 87 658 129 665ZM415 466C415 435 441 409 472 409C504 409 529 435 529 466C529 498 504 523 472 523C441 523 415 498 415 466ZM140 264C140 295 115 321 83 321C52 321 26 295 26 264C26 232 52 207 83 207C115 207 140 232 140 264Z" fill="currentColor"/></svg>'; }
      o.style.alignItems='center';
    } else if(nav==='fine'||nav==='dc'||nav==='ds'){
      bot.textContent=(nav==='fine')?'Fine':(nav==='dc'?'D.C.':'D.S.');
      bot.style.cssText='display:flex;align-items:flex-start;justify-content:center;height:'+S(16)+';font-family:"Noto Serif SC",Georgia,serif;font-style:italic;font-size:'+S(9.5)+';line-height:1;white-space:nowrap;padding-top:'+S(2)+';';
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
    const norm=normalizeTimeSignValue(sig);
    if(!norm) return document.createDocumentFragment();
    const parts=norm.split('/');
    const o=document.createElement('span');o.className='jp-timesig';o.setAttribute('data-ts',norm);
    const topPad=document.createElement('span');topPad.className='jp-timesig-pad jp-timesig-pad-top';o.appendChild(topPad);
    const stack=document.createElement('span');stack.className='jp-timesig-stack';
    const top=document.createElement('span');top.className='jp-timesig-top';top.textContent=parts[0];
    const bot=document.createElement('span');bot.className='jp-timesig-bot';bot.textContent=parts[1];
    stack.appendChild(top);stack.appendChild(bot);o.appendChild(stack);
    const botPad=document.createElement('span');botPad.className='jp-timesig-pad jp-timesig-pad-bot';o.appendChild(botPad);
    return o;
  }
  function makeJpPlain(sym){
    const pl=document.createElement('span');pl.className='jp-plain';
    const t=document.createElement('span');t.className='jp-plain-top';pl.appendChild(t);
    const s=document.createElement('span');s.className='jp-plain-sym'+(sym==='-'?' is-dash':'');s.textContent=sym;pl.appendChild(s);
    s.style.display='inline-flex';
    s.style.alignItems='center';
    s.style.justifyContent='center';
    s.style.width='1em';
    s.style.height='1em';
    if(sym==='-'){
      s.style.fontSize='calc(19px * var(--pl-n,1))';
      s.style.position='relative';
      s.style.top='-0.12em';
      s.style.lineHeight='1';
      s.style.overflow='visible';
      s.textContent='';
      const dashLine=document.createElement('span');
      dashLine.className='jp-dash-line';
      styleJpDashLineEl(dashLine);
      s.appendChild(dashLine);
    }
    const b=document.createElement('span');b.className='jp-plain-bot';pl.appendChild(b);
    return pl;
  }
  function setDots(el,cnt){
    el.innerHTML='';
    for(var i=0;i<cnt;i++){const d=document.createElement('span');d.textContent='·';el.appendChild(d);}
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
    el.style.right='calc(-5px * var(--pl-n,1))';
    el.style.top='47%';
    el.style.transform='translateY(-50%)';
    el.style.width='calc(4px * var(--pl-n,1))';
    el.style.height='calc(4px * var(--pl-n,1))';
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
    el.style.left='0.22em';
    el.style.right='0.22em';
    el.style.top='52.5%';
    el.style.height='calc(1.5px * var(--pl-n,1))';
    el.style.transform='translateY(-50%)';
    el.style.background='currentColor';
    el.style.borderRadius='2px';
    el.style.pointerEvents='none';
  }
  function makeJpUnderlineLine(level){
    const ln=document.createElement('span');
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
    const w=document.createElement('span');w.className='jp-dual';
    const t=document.createElement('span');t.className='jp-dual-top';t.appendChild(parseJpToken(pair.top,{inDual:true}));w.appendChild(t);
    const b=document.createElement('span');b.className='jp-dual-bot';b.appendChild(parseJpToken(pair.bot,{inDual:true}));w.appendChild(b);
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
  function parseJpToken(tok,opts){
    opts=opts||{};
    tok=String(tok||'');
    if(isBarlineTok(tok))return makeBarline(tok);
    const dual=!opts.inDual?parseDualJpToken(tok):null;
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
      const fake=tok==='sp___'?'0___':tok==='sp__'?'0__':tok==='sp_'?'0_':'0';
      const e2=parseJpToken(fake);
      e2.className+=' jp-sp';
      const ns=e2.querySelector('.jp-num')||e2.querySelector('.jp-plain-sym');
      if(ns)ns.style.visibility='hidden';
      return e2;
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
    let num=tok,isHigh=0,isLow=0,isDot=false,uline=0;
    if(num.slice(-3)==='___'){uline=3;num=num.slice(0,-3);} else if(num.slice(-2)==='__'){uline=2;num=num.slice(0,-2);} else if(num.slice(-1)==='_'){uline=1;num=num.slice(0,-1);}
    if(num.indexOf('\u00b7')>-1){isDot=true;num=num.replace(/\u00b7/g,'');}
    const hm=num.match(/^(.+?)('+)$/);if(hm){isHigh=hm[2].length;num=hm[1];}
    const lm=num.match(/^(.+?)(,+)$/);if(lm){isLow=lm[2].length;num=lm[1];}
    var acc='';
    const am=num.match(/^([#b\u266f\u266d\u266e=])([0-7])$/);
    if(am){acc=am[1]==='#'?'\u266f':am[1]==='b'?'\u266d':am[1]==='='?'\u266e':am[1];num=am[2];}
    var w=document.createElement('span');w.className='jp-wrap'+(acc?' has-acc':'')+(uline===3&&isLow>0?(isLow>=2?' jp-u3-low2':' jp-u3-low1'):'');
    if(acc)w.style.minWidth='1.35em';
    var td=document.createElement('span');td.className='jp-dot-top';setDots(td,isHigh>=2?2:isHigh);w.appendChild(td);
    var lw2=document.createElement('span');lw2.className='jp-lines-wrap';
    var numRow=document.createElement('span');numRow.className='jp-num-row';
    if(acc){var ac=document.createElement('span');ac.className='jp-acc';ac.textContent=acc;styleJpAccEl(ac);numRow.appendChild(ac);}
    var ns2=document.createElement('span');ns2.className='jp-num';ns2.textContent=num;styleJpNumEl(ns2);numRow.appendChild(ns2);
    if(isDot){var dot=document.createElement('span');dot.className='jp-aug';dot.textContent='·';styleJpAugEl(dot);ns2.appendChild(dot);}
    lw2.appendChild(numRow);
    if(uline>=1)lw2.appendChild(makeJpUnderlineLine(1));
    if(uline>=2)lw2.appendChild(makeJpUnderlineLine(2));
    if(uline>=3)lw2.appendChild(makeJpUnderlineLine(3));
    w.appendChild(lw2);
    var bot=document.createElement('span');bot.className='jp-dot-bot';setDots(bot,isLow>=2?2:isLow);w.appendChild(bot);
    if(graceList)attachJpGrace(w,graceList,!!acc);
    if(hasFermata){var fw=document.createElement('span');fw.className='jp-fermata has-svg';var fs=document.createElementNS('http://www.w3.org/2000/svg','svg');fs.setAttribute('class','jp-fermata-svg');fs.setAttribute('width','18');fs.setAttribute('height','11');fs.setAttribute('viewBox','0 0 18 11');fs.setAttribute('aria-hidden','true');var fp=document.createElementNS('http://www.w3.org/2000/svg','path');fp.setAttribute('d','M2 8.5 A7 6.8 0 0 1 16 8.5');fp.setAttribute('fill','none');fp.setAttribute('stroke','currentColor');fp.setAttribute('stroke-width','1.9');fp.setAttribute('stroke-linecap','round');var fc=document.createElementNS('http://www.w3.org/2000/svg','circle');fc.setAttribute('cx','9');fc.setAttribute('cy','8.4');fc.setAttribute('r','1.75');fc.setAttribute('fill','currentColor');fs.appendChild(fp);fs.appendChild(fc);fw.appendChild(fs);fw.appendChild(w);return fw;}
    return w;
  }

  function makeTuplet(n){
    var w=document.createElement('span');w.className='jp-tuplet';
    var br=document.createElement('span');br.className='jp-tuplet-br';w.appendChild(br);
    var nm=document.createElement('span');nm.className='jp-tuplet-num';nm.textContent=String(n);w.appendChild(nm);
    return w;
  }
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
        if(t==='[v1'||t==='[v2'||t===']v'||/^\[v:(.+)\]$/.test(t)){i++;continue;}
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

  const NOTE_MAP={C:0,'B#':0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,Fb:4,'E#':5,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11};
  const NOTES_SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const NOTES_FLAT =['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  const FLAT_KEYS=new Set(['F','Bb','Eb','Ab','Db','Gb','Cb']);
  const USE_FLAT_MINOR_ROOTS=new Set(['D','G','C','F','Bb','Eb']);
  const KEY_SET_AUTO=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const KEY_SET_SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  function parseKeyName(key){
    const k=(key||'').trim();
    if(!k)return {root:'C',suf:''};
    const m=k.match(/^([A-G](?:#|b)?)(.*)$/);
    if(!m)return {root:k,suf:''};
    return {root:m[1],suf:m[2]||''};
  }
  function needFlat(root,suf){
    const minor=/m(?!aj)/i.test(suf);
    if(minor) return USE_FLAT_MINOR_ROOTS.has(root);
    return FLAT_KEYS.has(root);
  }
  function trKeyName(key,st,useFlat){
    const {root,suf}=parseKeyName(key);
    if(NOTE_MAP[root]===undefined)return key;
    const n=(NOTE_MAP[root]+st+120)%12;
    const flat=(useFlat!==undefined)?useFlat:needFlat(root,suf);
    const nr=flat?NOTES_FLAT[n]:NOTES_SHARP[n];
    return nr+suf;
  }
  function trBass(bass,st,useFlat){
    return trKeyName(bass,st,useFlat);
  }
  function normLyricText(text){
    return String(text||'');
  }
  const IS_APPLE_DEVICE=/Mac|iPad|iPhone|iPod/.test(navigator.platform||'')||/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent||'');
  const GAP_CANDIDATES=['\u3164','\u3000','\u2003','\u00a0'];
  const GAP_CHAR_CACHE=new Map();
  const GAP_WIDTH_CACHE=new Map();
  function pickRenderableGapChar(el){
    if(!el||!document.body)return '\u3000';
    const cs=getComputedStyle(el);
    const key=[cs.font,cs.letterSpacing,cs.wordSpacing,cs.lineHeight].join('|');
    if(GAP_CHAR_CACHE.has(key))return GAP_CHAR_CACHE.get(key);
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;left:-9999px;top:-9999px;visibility:hidden;white-space:pre;pointer-events:none;';
    probe.style.font=cs.font;
    probe.style.letterSpacing=cs.letterSpacing;
    probe.style.wordSpacing=cs.wordSpacing;
    probe.style.lineHeight=cs.lineHeight;
    document.body.appendChild(probe);
    let pick='\u3000';
    for(const ch of GAP_CANDIDATES){
      probe.textContent=ch;
      if(probe.getBoundingClientRect().width>0.2){pick=ch;break;}
    }
    probe.remove();
    GAP_CHAR_CACHE.set(key,pick);
    return pick;
  }
  function measureGapWidth(el,sample){
    if(!el||!document.body)return 0;
    const cs=getComputedStyle(el);
    const key=[sample,cs.font,cs.letterSpacing,cs.wordSpacing,cs.lineHeight].join('|');
    if(GAP_WIDTH_CACHE.has(key))return GAP_WIDTH_CACHE.get(key);
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;left:-9999px;top:-9999px;visibility:hidden;white-space:pre;pointer-events:none;';
    probe.style.font=cs.font;
    probe.style.letterSpacing=cs.letterSpacing;
    probe.style.wordSpacing=cs.wordSpacing;
    probe.style.lineHeight=cs.lineHeight;
    probe.textContent=sample;
    document.body.appendChild(probe);
    const w=probe.getBoundingClientRect().width;
    probe.remove();
    GAP_WIDTH_CACHE.set(key,w);
    return w;
  }
  function appendGapNode(el,cls,width,ch){
    const gap=document.createElement('span');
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
    const raw=String(text||'');
    if(!IS_APPLE_DEVICE){
      el.textContent=normalizeRenderableGapText(el,raw);
      return;
    }
    const gapWidth=measureGapWidth(el,'0');
    el.textContent='';
    for(const ch of raw){
      if(ch==='\u3164') appendGapNode(el,'chord-gap',gapWidth,ch);
      else el.appendChild(document.createTextNode(ch));
    }
  }
  function setLyricContent(el,text){
    const raw=String(text||'');
    const gapChar=pickRenderableGapChar(el);
    const gapWidth=IS_APPLE_DEVICE?measureGapWidth(el,'我'):0;
    el.textContent='';
    for(const ch of raw){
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
/* justifyRows 开关：行内两端对齐，右端与最宽行对齐（短行除外） */
const ML_JUSTIFY_ROWS=true;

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
/* ═══════════ CECP-SCORE-INK v1 BEGIN ═══════════
   共享模块：移调谱自由笔记（GoodNotes 式 canvas 墨迹层）。
   权威版本 = shared/score-ink.js；宿主：musiclib.js / youth-engine.js（两处逐字节同步）。
   核心算法移植自 cecp-intercom/cecp.js 的 ink 层（bindInkPointer/drawStroke/
   penWidthFactor/eraseAt/pushInkOp），砍掉 WebSocket 同步/激光笔/文字框/形状工具；
   新增：按住不动自动拉直（GoodNotes 的「画线不松手变直线」）与按钮悬停/长按提示。

   设计约束：
   - 引擎(渲染谱面的代码)零改动：canvas 是谱容器里的一个 absolute 覆盖层，
     不参与 fitRows 测量，不影响任何几何。宿主只需在重渲染谱面后调 attach()。
   - 墨迹按「歌 + 调」分桶存 localStorage（cecp-score-ink:<songId>@<key>）：
     移调后排版完全不同，各画各的，跟 intercom 的 currentSongKey 同思路。
   - 坐标归一化到谱容器宽高，重放按当前尺寸缩放；排版随宽度变化时可能有偏移，
     这是练习标记的已知限制（intercom 同样如此）。
   - v1 已知限制：墨迹不进 PNG 导出、不进全屏放大器（两者走克隆，canvas 位图不随克隆走）。
   - 工具条按钮由宿主自己画（musiclib 用 .sw-ico-btn，youth 用自己的风格），
     本块只提供引擎 API + 提示气泡助手，不写死任何宿主类名。 */
function scoreInkCreate(opts){
  var host=opts.host;                       /* 谱容器（canvas 挂进去 absolute 盖住它） */
  var getKey=opts.getKey;                   /* ()=>'songId@F' 当前存储键 */
  var onState=opts.onState||function(){};   /* 工具/撤销可用性变化时回调宿主刷按钮 */
  /* 笔的各项参数照搬 cecp-intercom 的 ink 层（GoodNotes 那套）：
       pen   笔型 fountain(钢笔,有粗细变化) / ball(圆珠笔,恒定) / brush(画笔,更粗更软)
       width 笔尖粗细       press 压力灵敏度(0=完全恒定)
       flat  笔尖扁平度(0=圆头, 1=凿头, 按行笔方向变宽窄)
       stab  画笔稳定性(把落点往上一点拉, 磨掉手抖)
     荧光笔独立一套 hlWidth/hlAlpha，跟笔互不影响。 */
  var S={tool:'none',color:'#C0392B',strokes:[],undoStack:[],redoStack:[],
         pen:'fountain',width:2.4,press:0.5,flat:0,stab:0.2,
         hlWidth:11,hlAlpha:0.34,
         /* 形状 / 文字（照 intercom：形状四选 + 可填充；文字是落在谱上的文本框） */
         shape:'line',shapeWidth:3,shapeFill:false,fontSize:18,
         /* 橡皮三态：fine 精细 / std 标准 / stroke 笔画（碰到整根删） */
         eraseType:'std',eraseSize:1,eraseHlOnly:false,eraseFilter:{pen:true,hl:true},
         /* 每个工具各自记住自己的颜色（GoodNotes/intercom 都是这样） */
         colors:{pen:'#C0392B',hl:'#E9C46A',shape:'#1D5FBF',text:'#262626'}};
  var PEN_W=2.4,HL_W=11,HL_ALPHA=0.34;
  var ERASE_SIZES=[0.011,0.018,0.034];      /* 橡皮半径三档（归一化到谱宽），中档=原值 */
  var PEN_TYPES=[{id:'fountain',name:'钢笔'},{id:'ball',name:'圆珠笔'},{id:'brush',name:'画笔'}];
  var NIB=-Math.PI/4;                       /* 凿头笔尖的朝向 */
  function eraseR(){return ERASE_SIZES[Math.max(0,Math.min(ERASE_SIZES.length-1,S.eraseSize|0))];}
  var HOLD_MS=550,HOLD_EPS_PX=3.5;          /* 按住不动 0.55s 拉直 / 3.5 CSS px 内算"没动" */
  var SNAP_MIN_PTS=3,SNAP_MIN_PX=18;        /* 点太少(点按)或线太短的不拉直 */
  var FLASH_MS=180;                         /* 变直那一下的粗细脉冲时长 */
  var canvas=null,ctx=null,box={w:1,h:1},drawing=null,raf=0,holdTimer=0;
  var lastPt=null,lastMoveAt=0,holdAnchor=null,flashAt=0,eraseDrag=false,hoverPt=null;
  var saveTimer=0,ro=null,destroyed=false;

  function storeKey(){return 'cecp-score-ink:'+getKey();}
  /* 笔的设置跨歌通用，单独存一把（墨迹本身是按「歌+调」分桶的，两者别混）。 */
  var OPTS_KEY='cecp-score-ink-opts';
  function persistOpts(){
    try{localStorage.setItem(OPTS_KEY,JSON.stringify(api.getOpts()));}catch(_){}
  }
  function loadOpts(){
    try{
      var o=JSON.parse(localStorage.getItem(OPTS_KEY)||'null');
      if(o&&typeof o==='object'){
        if(o.pen)S.pen=o.pen;
        if(o.width!=null)S.width=+o.width||PEN_W;
        if(o.press!=null)S.press=+o.press;
        if(o.flat!=null)S.flat=+o.flat;
        if(o.stab!=null)S.stab=+o.stab;
        if(o.hlWidth!=null)S.hlWidth=+o.hlWidth||HL_W;
        if(o.hlAlpha!=null)S.hlAlpha=+o.hlAlpha;
        if(o.eraseSize!=null)S.eraseSize=o.eraseSize|0;
        if(o.eraseType)S.eraseType=o.eraseType;
        if(o.eraseHlOnly!=null)S.eraseHlOnly=!!o.eraseHlOnly;
        if(o.shape)S.shape=o.shape;
        if(o.shapeWidth!=null)S.shapeWidth=+o.shapeWidth;
        if(o.shapeFill!=null)S.shapeFill=!!o.shapeFill;
        if(o.fontSize!=null)S.fontSize=+o.fontSize;
        if(o.colors){['pen','hl','shape','text'].forEach(function(t){if(o.colors[t])S.colors[t]=o.colors[t];});}
        if(o.eraseFilter){
          if(o.eraseFilter.pen!=null)S.eraseFilter.pen=!!o.eraseFilter.pen;
          if(o.eraseFilter.hl!=null)S.eraseFilter.hl=!!o.eraseFilter.hl;
        }
      }
    }catch(_){}
  }
  function ensureCanvas(){
    if(canvas&&canvas.isConnected)return;
    if(canvas){try{canvas.remove();}catch(_){}}
    canvas=document.createElement('canvas');
    canvas.className='cecp-ink-layer';
    canvas.style.cssText='position:absolute;inset:0;z-index:30;touch-action:none;';
    if(getComputedStyle(host).position==='static')host.style.position='relative';
    host.appendChild(canvas);
    ctx=canvas.getContext('2d');
    bindPointer();
    syncInteractive();
  }
  function resize(){
    if(!canvas)return;
    /* ⚠️ 必须用「布局尺寸」(clientWidth/Height，transform 之前)，不能用
       getBoundingClientRect()(transform 之后的视觉尺寸)。谱容器常带 transform:scale(…)
       (A4 纸适配、fitRows 缩放)，而 canvas 就活在那个被缩放的坐标系里 ——
       拿视觉尺寸去设 style.width 等于再缩一次：实测 host 视觉 623px 时 canvas 只有
       496px(=623×0.7957)，画布盖不满谱、归一化坐标整体偏 0.043，橡皮永远擦不中。
       用 clientWidth 而不是 offsetWidth：canvas 是 inset:0 的绝对定位子节点，
       包含块是宿主的 padding box —— clientWidth 正好是它，offsetWidth 还含 border。
       今天 .sw-lb 没 border 两者相等，加了就会错。 */
    var r=host.getBoundingClientRect();
    var w=Math.max(1,host.clientWidth||r.width),h=Math.max(1,host.clientHeight||r.height);
    box={w:w,h:h};
    var dpr=Math.min(2.5,window.devicePixelRatio||1);
    /* ⚠️ 面积上限：改用布局尺寸后 box.h 不再是「视口高」而是「整首歌高」(常见 1200~4000px)，
       dpr 2.5 下位图能到 2500×10000 = 25M 像素，超过 iOS Safari 的 canvas 面积上限
       (约 16.7M) 整块会直接变空白 —— 比它想修的 bug 更难查。按面积把 dpr 夹回来，
       CSS 尺寸不变、只是位图密度降一点，长歌上肉眼几乎看不出。 */
    var MAX_AREA=15200000;                     /* 留约 5% 余量，别顶着 16.7M 的天花板 */
    if(w*h*dpr*dpr>MAX_AREA)dpr=Math.sqrt(MAX_AREA/(w*h));
    canvas.width=Math.max(1,Math.floor(w*dpr));   /* floor 不 round：宁可少一行像素也别反超 */
    canvas.height=Math.max(1,Math.floor(h*dpr));
    /* style 尺寸必须显式设成布局尺寸：canvas 的 width 属性会兼作 CSS 尺寸，
       不设的话位图宽会把 inset:0 顶掉，画布反而撑成两倍。 */
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    /* 变换从「实际位图尺寸 ÷ 布局尺寸」反推，而不是用 dpr —— 上面夹紧和取整之后
       两者可能已经对不上，用 dpr 会让墨迹整体错位。这样写永远自洽。 */
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    redraw();
  }
  /* 粗细跟着谱宽缩放：手机上和桌面看着一样粗（intercom 的 inkScale 同思路） */
  function scale(){return Math.max(0.5,Math.min(1.6,box.w/900));}

  /* 变直那一下的「啪」：只作用于刚被拉直的这一笔，粗细脉冲 FLASH_MS 后归位。
     不引任何动画库——脉冲期间靠 scheduleRedraw 自己续帧，t 到 1 自动停。
     只动 lineWidth，颜色与透明度一律不碰（荧光笔的 alpha 保持 HL_ALPHA）。 */
  function flashBoost(s){
    if(s!==drawing||!s.snapped||!flashAt)return 1;
    var t=(Date.now()-flashAt)/FLASH_MS;
    if(t>=1){flashAt=0;return 1;}
    if(t<0)t=0;
    var e=(1-t)*(1-t);                      /* 起手最粗、快速收回 */
    scheduleRedraw();
    return 1+((s.tool==='hl')?0.35:0.85)*e;  /* 荧光笔本来就粗，幅度小一半 */
  }

  function drawStroke(s){
    var pts=s.pts||[];if(!pts.length)return;
    var P=pts.map(function(p){return [p[0]*box.w,p[1]*box.h,p[2]==null?1:p[2]];});
    var k=scale();
    ctx.save();
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle=s.color;
    var pen=s.pen||'fountain';
    var base=s.width*k*flashBoost(s);
    /* 三种笔型的观感差别（照搬 intercom）：画笔更粗更软、圆珠笔略实、钢笔默认 */
    if(s.tool==='hl'){ctx.globalAlpha=s.alpha||HL_ALPHA;}
    else if(pen==='brush'){ctx.globalAlpha=0.86;base=s.width*1.45*k*flashBoost(s);}
    else if(pen==='ball'){ctx.globalAlpha=0.97;}
    var varying=(s.tool==='pen'&&pen!=='ball');   /* 圆珠笔恒定粗细 */
    var flat=s.flat||0;
    /* 文字：落在谱上的一段文本（照 intercom，存的是归一化左上角 + 字号） */
    if(s.tool==='text'){
      ctx.globalAlpha=1;
      ctx.fillStyle=s.color;
      ctx.textBaseline='top';
      var fs=Math.max(9,(s.fontSize||18)*k);
      ctx.font='600 '+fs+'px -apple-system,BlinkMacSystemFont,"Noto Sans SC",sans-serif';
      String(s.text||'').split('\n').forEach(function(line,li){
        ctx.fillText(line,P[0][0],P[0][1]+li*fs*1.28);
      });
      ctx.restore();return;
    }
    /* 形状：直线 / 矩形 / 椭圆 / 箭头（起点 P[0] → 终点 P[末]） */
    if(s.shape&&P.length>=2){
      var A=P[0],B2=P[P.length-1];
      ctx.lineWidth=Math.max(0.5,base);
      ctx.beginPath();
      if(s.shape==='line'){ctx.moveTo(A[0],A[1]);ctx.lineTo(B2[0],B2[1]);}
      else if(s.shape==='rect'){ctx.rect(A[0],A[1],B2[0]-A[0],B2[1]-A[1]);}
      else if(s.shape==='ellipse'){
        ctx.ellipse((A[0]+B2[0])/2,(A[1]+B2[1])/2,
          Math.abs(B2[0]-A[0])/2,Math.abs(B2[1]-A[1])/2,0,0,Math.PI*2);
      }else if(s.shape==='arrow'){
        ctx.moveTo(A[0],A[1]);ctx.lineTo(B2[0],B2[1]);
        var ang=Math.atan2(B2[1]-A[1],B2[0]-A[0]),hh=Math.max(9,base*3);
        ctx.moveTo(B2[0],B2[1]);ctx.lineTo(B2[0]-hh*Math.cos(ang-0.42),B2[1]-hh*Math.sin(ang-0.42));
        ctx.moveTo(B2[0],B2[1]);ctx.lineTo(B2[0]-hh*Math.cos(ang+0.42),B2[1]-hh*Math.sin(ang+0.42));
      }
      /* 闭合图形可填充（GoodNotes 的「填充颜色」），淡一点免得盖住谱 */
      if(s.fill&&(s.shape==='rect'||s.shape==='ellipse')){
        ctx.save();ctx.globalAlpha=(ctx.globalAlpha||1)*0.22;
        ctx.fillStyle=s.color;ctx.fill();ctx.restore();
      }
      ctx.stroke();ctx.restore();return;
    }
    if(P.length<3){
      ctx.lineWidth=base;
      ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);
      for(var i=1;i<P.length;i++)ctx.lineTo(P[i][0],P[i][1]);
      if(P.length===1)ctx.lineTo(P[0][0]+0.1,P[0][1]+0.1);
      ctx.stroke();ctx.restore();return;
    }
    /* ⚠️ 粗细不变的笔画（荧光笔、圆珠笔）必须「整条一次画完」，不能逐段 stroke。
       逐段画时每段都是独立的 beginPath+stroke，半透明的荧光笔在每个接头处会被
       叠加两遍、再配上圆头线帽，看起来就是一串珠子（用户报的「一点一点的」）。
       这条快速路径是 intercom drawStroke 里就有的，之前漏搬了。 */
    if(!varying&&!flat){
      ctx.lineWidth=base;
      ctx.beginPath();
      ctx.moveTo(P[0][0],P[0][1]);
      for(var q=1;q<P.length-1;q++){
        ctx.quadraticCurveTo(P[q][0],P[q][1],(P[q][0]+P[q+1][0])/2,(P[q][1]+P[q+1][1])/2);
      }
      ctx.lineTo(P[P.length-1][0],P[P.length-1][1]);
      ctx.stroke();ctx.restore();return;
    }
    /* 逐段二次贝塞尔取中点：既平滑又支持粗细渐变（照抄 intercom drawStroke） */
    var prevM=[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2];
    ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);ctx.lineTo(prevM[0],prevM[1]);
    ctx.lineWidth=Math.max(0.35,base*(varying?(P[0][2]||1):1));ctx.stroke();
    for(var j=1;j<P.length-1;j++){
      var m1=[(P[j][0]+P[j+1][0])/2,(P[j][1]+P[j+1][1])/2];
      var lw=base*(varying?(P[j][2]||1):1);
      /* 凿头笔尖：线宽随「行笔方向与笔尖朝向的夹角」变化，
         顺着笔尖方向走最细、垂直最粗 —— 书法笔的观感。 */
      if(flat){
        var th=Math.atan2(m1[1]-prevM[1],m1[0]-prevM[0]);
        lw*=1-flat*0.82*(1-Math.abs(Math.sin(th-NIB)));
      }
      ctx.lineWidth=Math.max(0.35,lw);
      ctx.beginPath();ctx.moveTo(prevM[0],prevM[1]);
      ctx.quadraticCurveTo(P[j][0],P[j][1],m1[0],m1[1]);ctx.stroke();
      prevM=m1;
    }
    ctx.beginPath();
    ctx.lineWidth=Math.max(0.35,base*(varying?(P[P.length-1][2]||1):1));
    ctx.moveTo(prevM[0],prevM[1]);ctx.lineTo(P[P.length-1][0],P[P.length-1][1]);
    ctx.stroke();ctx.restore();
  }
  function redraw(){
    if(!ctx)return;
    ctx.clearRect(0,0,box.w,box.h);
    for(var i=0;i<S.strokes.length;i++)drawStroke(S.strokes[i]);
    if(drawing)drawStroke(drawing);
    drawEraseRing();
  }
  /* 橡皮光标：画一个跟实际判定半径等大的圈。
     系统光标(cell/crosshair)完全看不出擦除范围有多大，三档大小也就没了意义；
     画在画布上还有个好处——触屏和触控笔也看得见，CSS cursor 在触屏上根本不显示。 */
  function drawEraseRing(){
    if(S.tool!=='erase'||!hoverPt||!ctx)return;
    var r=eraseR()*(S.eraseType==='fine'?0.45:1)*box.w;
    ctx.save();
    ctx.beginPath();
    ctx.arc(hoverPt[0]*box.w,hoverPt[1]*box.h,r,0,Math.PI*2);
    /* 双色描边：深浅底上都看得见，不用管主题 */
    ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.stroke();
    ctx.lineWidth=1.4;ctx.strokeStyle='rgba(0,0,0,.75)';ctx.stroke();
    ctx.restore();
  }
  function scheduleRedraw(){
    if(raf)return;
    raf=requestAnimationFrame(function(){raf=0;if(!destroyed)redraw();});
  }

  /* 每个采样点的粗细系数：真压感优先，退回「快=细、慢=粗」（intercom penWidthFactor） */
  function widthFactor(ev,p,prev){
    if(S.tool!=='pen')return 1;
    if(S.pen==='ball')return 1;                     /* 圆珠笔恒定 */
    var f;
    var pr=(typeof ev.pressure==='number'&&ev.pressure>0&&ev.pressure!==0.5)?ev.pressure:-1;
    if(pr>=0){f=0.4+pr*1.25;}                       /* 真压感（Apple Pencil） */
    else{
      var dx=(p[0]-prev[0])*box.w,dy=(p[1]-prev[1])*box.h;
      var v=Math.sqrt(dx*dx+dy*dy);
      f=1.3-Math.min(1,v/22)*0.8;                   /* 没压感就用「划得越快越细」 */
    }
    if(S.pen==='brush')f=0.65+(f-0.65)*1.4;         /* 画笔的变化更夸张 */
    /* 压力灵敏度 = 这个变化生效多少；0 就完全恒定 */
    return Math.max(0.18,1+(f-1)*(S.press==null?0.5:S.press));
  }

  /* 点到线段距离的整笔命中（橡皮=碰到就整根删，GoodNotes 的「笔画橡皮擦」） */
  function strokeHit(st,p,r){
    var pts=st.pts||[],ar=box.w/(box.h||1);
    function segDist(a,b){
      var ax=a[0],ay=a[1]/(ar||1)*ar,bx=b[0],by=b[1];
      var px=p[0],py=p[1];
      var vx=bx-ax,vy=(by-ay);
      var t=((px-ax)*vx+(py-ay)*vy)/((vx*vx+vy*vy)||1e-9);
      t=Math.max(0,Math.min(1,t));
      var qx=ax+vx*t,qy=ay+vy*t;
      var dx=px-qx,dy=(py-qy)*(box.h/box.w);
      return Math.sqrt(dx*dx+dy*dy);
    }
    if(pts.length===1)return segDist(pts[0],pts[0])<r;
    for(var i=0;i<pts.length-1;i++)if(segDist(pts[i],pts[i+1])<r)return true;
    return false;
  }
  /* 橡皮三态（照 intercom）：
       fine   精细 —— 判定半径缩到 45%，擦得很准
       std    标准 —— 局部擦：把碰到的点挖掉，一条拆成若干段
       stroke 笔画 —— 碰到就整根删
     「只擦荧光笔」开着时其它笔迹一律跳过；文字和形状没法半截擦，碰到就整个删。 */
  function eraseAt(p){
    var et=S.eraseType||'std';
    var r=eraseR()*(et==='fine'?0.45:1);
    var hlOnly=!!S.eraseHlOnly;
    function erasable(st){
      if(hlOnly)return st.tool==='hl';
      var kind=(st.tool==='hl')?'hl':'pen';
      return !(S.eraseFilter&&S.eraseFilter[kind]===false);
    }
    function hit(st){return erasable(st)&&strokeHit(st,p,r);}
    if(et==='stroke'){
      var gone=[];
      S.strokes=S.strokes.filter(function(st){
        if(!hit(st))return true;
        gone.push(st);return false;
      });
      if(gone.length){pushOp({del:gone,add:[]});scheduleRedraw();persist();}
      return;
    }
    /* 局部擦：按点判定，挖掉碰到的点，剩下的连续段各自成为一条新笔画 */
    var ar=box.w/(box.h||1);
    function near(q){
      var dx=q[0]-p[0],dy=(q[1]-p[1])/(ar||1);
      return Math.sqrt(dx*dx+dy*dy)<r;
    }
    var changed=false,out=[],delOld=[],addNew=[];
    S.strokes.forEach(function(st){
      if(!hit(st)){out.push(st);return;}
      changed=true;delOld.push(st);
      if(st.tool==='text'||st.shape)return;      /* 文字/形状：碰到整个删 */
      var seg=[];
      (st.pts||[]).forEach(function(q){
        if(near(q)){
          if(seg.length>1){var f=splitStroke(st,seg);out.push(f);addNew.push(f);}
          seg=[];
        }else seg.push(q);
      });
      if(seg.length>1){var f2=splitStroke(st,seg);out.push(f2);addNew.push(f2);}
    });
    if(changed){
      S.strokes=out;pushOp({del:delOld,add:addNew});scheduleRedraw();persist();
    }
  }
  function splitStroke(src,pts){
    return {id:nid(),tool:src.tool,color:src.color,width:src.width,
      alpha:src.alpha,pen:src.pen,flat:src.flat,pts:pts.slice()};
  }

  /* 文字工具：在点的位置长出一个 textarea，写完（失焦或 Esc）落成一条 text 笔画。
     直接用真实 textarea 而不是自绘输入，中文输入法、光标、选中全都免费得到。 */
  function openTextBox(p){
    if(!canvas||!canvas.parentNode)return;
    var k=scale(),fs=Math.max(9,(S.fontSize||18)*k);
    var ta=document.createElement('textarea');
    ta.className='cecp-ink-text';
    ta.setAttribute('aria-label','在谱上写字');
    ta.style.cssText='position:absolute;z-index:31;margin:0;padding:2px 4px;border:1px dashed '
      +toolColor('text')+';border-radius:4px;background:transparent;resize:none;overflow:hidden;'
      +'outline:none;line-height:1.28;white-space:pre;min-width:2em;'
      +'left:'+(p[0]*box.w)+'px;top:'+(p[1]*box.h)+'px;'
      +'font:600 '+fs+'px -apple-system,BlinkMacSystemFont,"Noto Sans SC",sans-serif;'
      +'color:'+toolColor('text')+';';
    canvas.parentNode.appendChild(ta);
    var fit=function(){ta.style.height='0px';ta.style.height=ta.scrollHeight+'px';
      ta.style.width='0px';ta.style.width=(ta.scrollWidth+8)+'px';};
    ta.addEventListener('input',fit);
    var done=false;
    function commit(){
      if(done)return;done=true;
      var txt=ta.value.replace(/\s+$/,'');
      try{ta.remove();}catch(_){}
      if(!txt)return;
      var st={id:nid(),tool:'text',color:toolColor('text'),text:txt,
        fontSize:S.fontSize,width:1,pts:[[p[0],p[1],1]]};
      S.strokes.push(st);pushOp({del:[],add:[st]});
      scheduleRedraw();persist();onState(api);
    }
    ta.addEventListener('blur',commit);
    ta.addEventListener('keydown',function(e){
      if(e.key==='Escape'){e.preventDefault();ta.value='';commit();}
    });
    setTimeout(function(){try{ta.focus();fit();}catch(_){}} ,0);
  }

  function pushOp(op){
    if(!op||(!(op.del||[]).length&&!(op.add||[]).length))return;
    S.undoStack.push(op);
    if(S.undoStack.length>60)S.undoStack.shift();
    S.redoStack.length=0;
    onState(api);
  }
  function applyOp(op,reverse){
    var remove=reverse?(op.add||[]):(op.del||[]);
    var restore=reverse?(op.del||[]):(op.add||[]);
    var kill={};remove.forEach(function(x){kill[x.id]=1;});
    S.strokes=S.strokes.filter(function(x){return !kill[x.id];});
    restore.forEach(function(x){S.strokes.push(x);});
    scheduleRedraw();persist();onState(api);
  }

  function persist(){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(function(){
      try{
        if(S.strokes.length)localStorage.setItem(storeKey(),JSON.stringify({v:1,strokes:S.strokes}));
        else localStorage.removeItem(storeKey());
      }catch(_){}
    },250);
  }
  function load(){
    S.strokes=[];S.undoStack=[];S.redoStack=[];
    try{
      var raw=localStorage.getItem(storeKey());
      if(raw){var d=JSON.parse(raw);if(d&&d.strokes)S.strokes=d.strokes;}
    }catch(_){}
    onState(api);
  }

  function nid(){return 'ink'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
  function norm(ev){
    var r=host.getBoundingClientRect();
    return [(ev.clientX-r.left)/(r.width||1),(ev.clientY-r.top)/(r.height||1)];
  }
  /* 按住不动自动拉直（GoodNotes）：笔尖不抬、原地停住 HOLD_MS，整笔瞬间换成
     起点→当前点的直线；之后继续拖只动终点，抬笔落定。
     用「一个可重置的 setTimeout」而不是轮询：触发时刻精确落在最后一次有效移动
     + HOLD_MS（轮询是 HOLD_MS+[0,110) 的随机值，手感发飘，GoodNotes 的"准"就来自这个确定性）。
     ⚠️ setTimeout 和 setInterval 被后台标签降频的规则完全一样，换定时器种类躲不掉，
     所以 pointermove 里再兜一次时间比对：定时器晚到时只要还有事件进来就立刻补判。
     真机按笔时页面必在前台，降频不成立；降频只影响自动化测试。 */
  /* 触控笔的「临时橡皮」判定：笔尾(32) 或 笔杆侧键(2)。
     只认 pointerType==='pen'，免得鼠标右键/中键被误判成橡皮。 */
  function penErase(ev){
    if(!ev||ev.pointerType!=='pen')return false;
    var b=ev.buttons||0;
    return !!(b&32)||!!(b&2);
  }
  /* 每个工具各自记住颜色；老数据里只有单个 color 时回退到它 */
  function toolColor(t){
    var c=S.colors&&S.colors[t];
    return c||S.color;
  }
  function holdDue(){
    return !!drawing&&!drawing.snapped&&(Date.now()-lastMoveAt)>=HOLD_MS;
  }
  function snapStraight(){
    if(!drawing||drawing.snapped)return false;
    var pts=drawing.pts;
    if(pts.length<SNAP_MIN_PTS)return false;        /* 就是个点按，不算一笔 */
    var a=pts[0],b=pts[pts.length-1];
    var dx=(b[0]-a[0])*box.w,dy=(b[1]-a[1])*box.h;
    if(Math.sqrt(dx*dx+dy*dy)<SNAP_MIN_PX)return false;   /* 太短，别拉 */
    drawing.snapped=true;
    drawing.pts=[[a[0],a[1],1],[b[0],b[1],1]];
    flashAt=Date.now();                             /* 触发"啪"一下的粗细脉冲 */
    scheduleRedraw();
    return true;
  }
  function armHold(){
    clearTimeout(holdTimer);holdTimer=0;
    if(!drawing||drawing.snapped)return;
    var wait=HOLD_MS-(Date.now()-lastMoveAt);
    holdTimer=setTimeout(function(){
      holdTimer=0;
      if(!drawing||drawing.snapped)return;
      if(holdDue())snapStraight();else armHold();    /* 期间又动过：按剩余时间再等 */
    },wait>0?wait:0);
  }
  /* 收一个采样点（普通 pointermove 与 getCoalescedEvents 走同一条路，避免两份逻辑跑偏）。 */
  function addSample(ev){
    if(!drawing||drawing.snapped)return;
    var p=norm(ev);
    var lastP=drawing.pts[drawing.pts.length-1];
    /* 画笔稳定性：把落点往上一个点拉回一些，手抖就被磨掉（GoodNotes 的「画笔稳定性」）。
       必须放在「丢掉过密点」之前 —— 先平滑再抽稀，否则磨出来的点又被当成密点丢了。 */
    var st=S.stab||0;
    if(st>0&&S.tool!=='erase'){
      var k2=1-st*0.8;
      p=[lastP[0]+(p[0]-lastP[0])*k2,lastP[1]+(p[1]-lastP[1])*k2];
    }
    var dx=p[0]-lastP[0],dy=p[1]-lastP[1];
    if(dx*dx+dy*dy<0.0000045)return;              /* 太密的点丢掉（intercom 同款阈值） */
    /* 「有没有动」必须按 CSS px 算：归一化的 y 除的是谱高，长谱里 0.006 能到 20+px、
       手机的 x 却只有 2.2px（box.w≈360），各向异性导致手指按住不动的抖动一直在刷新
       计时器，拉直因此几乎永远触发不了。
       而且要跟「停住那一刻的锚点」比、不跟上一个采样点比——否则慢慢匀速画的线
       每一步都够小，会被误判成没动而强行拉直。 */
    var ax=(p[0]-holdAnchor[0])*box.w,ay=(p[1]-holdAnchor[1])*box.h;
    if(Math.sqrt(ax*ax+ay*ay)>HOLD_EPS_PX){
      lastMoveAt=Date.now();holdAnchor=p;armHold();
    }
    drawing.pts.push([p[0],p[1],widthFactor(ev,p,lastP)]);
    lastPt=p;
  }

  function bindPointer(){
    canvas.addEventListener('pointerdown',function(ev){
      if(S.tool==='none'&&!penErase(ev))return;
      ev.preventDefault();
      try{canvas.setPointerCapture(ev.pointerId);}catch(_){}
      var p=norm(ev);
      /* 触控笔的侧键 / 笔尾橡皮：按住期间临时当橡皮用，松开自动回到原工具。
         这是标准 PointerEvent，S Pen / 小米笔 / Surface Pen / Wacom 都报：
           buttons & 32 = 笔尾（把笔翻过来擦）
           buttons & 2  = 笔杆侧键
         ⚠️ Apple Pencil 的双击/捏握做不到 —— 那是 iPadOS 的 UIPencilInteraction，
         只给原生 app，Safari 完全不暴露给网页，没有任何绕法。 */
      if(penErase(ev)){eraseAt(p);eraseDrag=true;return;}
      if(S.tool==='erase'){eraseAt(p);return;}
      if(S.tool==='text'){openTextBox(p);return;}
      /* 笔型/扁平度随笔画一起存：改了设置不会把已经画好的笔画一起变样，
         跟 GoodNotes 一致（每一笔记住自己是用什么笔画的）。 */
      drawing={id:nid(),tool:S.tool,color:toolColor(S.tool),
        width:S.tool==='hl'?S.hlWidth:(S.tool==='shape'?S.shapeWidth:S.width),
        alpha:S.tool==='hl'?S.hlAlpha:1,
        pen:(S.tool==='hl'||S.tool==='shape')?undefined:S.pen,
        flat:(S.tool==='hl'||S.tool==='shape')?0:S.flat,
        shape:S.tool==='shape'?S.shape:undefined,
        fill:S.tool==='shape'?!!S.shapeFill:undefined,
        pts:[[p[0],p[1],1]]};
      lastPt=p;lastMoveAt=Date.now();holdAnchor=p;flashAt=0;
      if(S.tool!=='shape')armHold();      /* 形状本来就是直的，不需要按住拉直 */
    });
    canvas.addEventListener('pointermove',function(ev){
      /* 橡皮的圈要跟着指针走：不按下也记录位置 */
      if(S.tool==='erase'){hoverPt=norm(ev);scheduleRedraw();}
      /* 侧键/笔尾按住期间：一路擦，不管当前选的是什么工具 */
      if(eraseDrag||penErase(ev)){
        if(ev.buttons){eraseDrag=true;ev.preventDefault();eraseAt(norm(ev));return;}
        eraseDrag=false;
      }
      if(S.tool==='none')return;
      var p=norm(ev);
      if(S.tool==='erase'){if(ev.buttons)eraseAt(p);return;}
      if(!drawing)return;
      ev.preventDefault();
      /* 形状：起点固定，终点跟着手指走，一直是两点 */
      if(drawing.shape){
        drawing.pts[1]=[p[0],p[1],1];
        scheduleRedraw();return;
      }
      if(holdDue())snapStraight();                  /* 定时器被降频/晚到的兜底：有事件就补判 */
      /* 高频采样：Apple Pencil 采到 240Hz，而 pointermove 只派发 60~120Hz，
         中间的点被浏览器合并掉了。getCoalescedEvents() 把它们全取回来逐个入笔，
         快速划线时的折线感明显减少。intercom 没做这一步，这里比它更顺。
         浏览器不支持时自动退回单点，行为不变。 */
      if(!drawing.snapped&&!drawing.shape&&ev.getCoalescedEvents){
        var co=null;
        try{co=ev.getCoalescedEvents();}catch(_){co=null;}
        if(co&&co.length>1){
          for(var ci=0;ci<co.length;ci++)addSample(co[ci]);
          return;
        }
      }
      if(drawing.snapped){                          /* 已拉直：只动终点 */
        drawing.pts[1]=[p[0],p[1],1];
        lastMoveAt=Date.now();
        scheduleRedraw();return;
      }
      addSample(ev);
      scheduleRedraw();
    });
    var finish=function(){
      clearTimeout(holdTimer);holdTimer=0;
      flashAt=0;holdAnchor=null;
      var d=drawing;drawing=null;
      if(!d)return;
      if(d.pts.length<2)d.pts.push([d.pts[0][0]+0.001,d.pts[0][1]+0.001,1]);
      delete d.snapped;
      S.strokes.push(d);
      pushOp({del:[],add:[d]});
      scheduleRedraw();persist();
    };
    canvas.addEventListener('pointerup',finish);
    canvas.addEventListener('pointercancel',finish);
  }
  function syncInteractive(){
    if(!canvas)return;
    /* 没选工具时画布完全不吃事件：谱照常滚、和弦照常点 */
    canvas.style.pointerEvents=(S.tool==='none')?'none':'auto';
    canvas.style.cursor=S.tool==='erase'?'none':(S.tool==='none'?'':'crosshair');
    if(S.tool!=='erase'){hoverPt=null;scheduleRedraw();}
  }

  var api={
    attach:function(){                      /* 谱面重渲染(移调/初次)后调用：幂等 */
      if(destroyed)return;
      ensureCanvas();
      if(!ro&&typeof ResizeObserver!=='undefined'){
        ro=new ResizeObserver(function(){resize();});
        ro.observe(host);
      }
      resize();load();scheduleRedraw();
    },
    setTool:function(t){S.tool=(S.tool===t)?'none':t;syncInteractive();onState(api);},
    getTool:function(){return S.tool;},
    setColor:function(c){
      /* 颜色写进「当前工具」的槽位：每个工具各自记住自己的颜色（intercom/GoodNotes 同款）。
         S.color 仍同步更新，作为老数据/未知工具的回退。 */
      S.color=c;
      var t=(S.tool==='none')?'pen':S.tool;
      if(S.colors[t]!==undefined)S.colors[t]=c;
      if(S.tool==='none')S.tool='pen';
      persistOpts();syncInteractive();onState(api);
    },
    getToolColor:function(t){return toolColor(t||S.tool);},
    /* 笔/荧光笔/橡皮的各项设置。只改设置不动已有笔画（每一笔记住自己是用什么笔画的）。 */
    penTypes:function(){return PEN_TYPES.slice();},
    eraseSizes:function(){return ERASE_SIZES.length;},
    getOpts:function(){
      return {pen:S.pen,width:S.width,press:S.press,flat:S.flat,stab:S.stab,
              hlWidth:S.hlWidth,hlAlpha:S.hlAlpha,
              shape:S.shape,shapeWidth:S.shapeWidth,shapeFill:!!S.shapeFill,fontSize:S.fontSize,
              eraseType:S.eraseType,eraseSize:S.eraseSize,eraseHlOnly:!!S.eraseHlOnly,
              eraseFilter:{pen:S.eraseFilter.pen!==false,hl:S.eraseFilter.hl!==false},
              colors:{pen:S.colors.pen,hl:S.colors.hl,shape:S.colors.shape,text:S.colors.text}};
    },
    setOpts:function(o){
      if(!o)return;
      if(o.pen)S.pen=o.pen;
      if(o.width!=null)S.width=Math.max(0.6,Math.min(14,+o.width||PEN_W));
      if(o.press!=null)S.press=Math.max(0,Math.min(1,+o.press));
      if(o.flat!=null)S.flat=Math.max(0,Math.min(1,+o.flat));
      if(o.stab!=null)S.stab=Math.max(0,Math.min(1,+o.stab));
      if(o.hlWidth!=null)S.hlWidth=Math.max(4,Math.min(30,+o.hlWidth||HL_W));
      if(o.hlAlpha!=null)S.hlAlpha=Math.max(0.1,Math.min(0.9,+o.hlAlpha));
      if(o.shape)S.shape=o.shape;
      if(o.shapeWidth!=null)S.shapeWidth=Math.max(0.6,Math.min(14,+o.shapeWidth||3));
      if(o.shapeFill!=null)S.shapeFill=!!o.shapeFill;
      if(o.fontSize!=null)S.fontSize=Math.max(10,Math.min(64,+o.fontSize||18));
      if(o.eraseType)S.eraseType=o.eraseType;
      if(o.eraseHlOnly!=null)S.eraseHlOnly=!!o.eraseHlOnly;
      if(o.eraseSize!=null)S.eraseSize=Math.max(0,Math.min(ERASE_SIZES.length-1,o.eraseSize|0));
      if(o.eraseFilter){
        if(o.eraseFilter.pen!=null)S.eraseFilter.pen=!!o.eraseFilter.pen;
        if(o.eraseFilter.hl!=null)S.eraseFilter.hl=!!o.eraseFilter.hl;
      }
      if(o.colors){
        ['pen','hl','shape','text'].forEach(function(t){
          if(o.colors[t])S.colors[t]=o.colors[t];
        });
      }
      persistOpts();onState(api);
    },
    /* 给设置面板画实时预览用：按当前参数在任意 canvas 上画一条示例笔画 */
    previewTo:function(cv,tool){
      if(!cv)return;
      var c2=cv.getContext('2d'),W=cv.width,H=cv.height;
      c2.clearRect(0,0,W,H);
      var pts=[],i,n=34;
      for(i=0;i<=n;i++){
        var t=i/n;
        pts.push([0.08+t*0.84,0.5+Math.sin(t*Math.PI*1.9)*0.30,
          /* 用速度模型造一条有粗细起伏的示例，跟真笔一个公式 */
          Math.max(0.18,1+((1.3-Math.min(1,(Math.abs(Math.cos(t*Math.PI*1.9))*14)/22)*0.8)-1)*(S.press==null?0.5:S.press))]);
      }
      var isHl=(tool==='hl');
      var s={tool:isHl?'hl':'pen',color:S.color,
             width:isHl?S.hlWidth:S.width,alpha:isHl?S.hlAlpha:1,
             pen:isHl?undefined:S.pen,flat:isHl?0:S.flat,pts:pts};
      var savedBox=box,savedCtx=ctx;
      box={w:W,h:H};ctx=c2;
      try{drawStroke(s);}finally{box=savedBox;ctx=savedCtx;}
    },
    getColor:function(){return S.color;},
    undo:function(){var op=S.undoStack.pop();if(op){S.redoStack.push(op);applyOp(op,true);}},
    redo:function(){var op=S.redoStack.pop();if(op){S.undoStack.push(op);applyOp(op,false);}},
    canUndo:function(){return S.undoStack.length>0;},
    canRedo:function(){return S.redoStack.length>0;},
    clearAll:function(){
      if(!S.strokes.length)return;
      var gone=S.strokes.slice();
      S.strokes=[];pushOp({del:gone,add:[]});scheduleRedraw();persist();
    },
    hasStrokes:function(){return S.strokes.length>0;},
    reload:function(){load();scheduleRedraw();},   /* 调变了：换存储桶重读 */
    /* 只给验证用：控制台里直接看 hold 状态机，不必靠真实计时去猜 */
    __hold:function(){
      return {ms:HOLD_MS,epsPx:HOLD_EPS_PX,minPts:SNAP_MIN_PTS,minPx:SNAP_MIN_PX,
        drawing:!!drawing,snapped:!!(drawing&&drawing.snapped),
        pts:drawing?drawing.pts.length:0,
        sinceMove:drawing?(Date.now()-lastMoveAt):-1,
        armed:!!holdTimer,due:holdDue(),box:{w:box.w,h:box.h}};
    },
    destroy:function(){
      destroyed=true;clearTimeout(holdTimer);clearTimeout(saveTimer);
      if(ro){try{ro.disconnect();}catch(_){}ro=null;}
      if(canvas){try{canvas.remove();}catch(_){}canvas=null;}
    }
  };
  loadOpts();          /* 笔的设置跨歌记住，建 api 之后立刻读回 */
  return api;
}

/* 按钮提示气泡：桌面悬停 350ms / 触屏长按 480ms 显示按钮用途。
   一个页面共用一个气泡节点。不吃掉任何点击。 */
/* 导出用：把克隆体里的空白墨迹画布换成实时画布的位图。
   canvas 的像素不随 cloneNode 走，克隆出来永远是空的 —— 这就是为什么
   墨迹一直进不了导出的 PNG。换成 <img src=toDataURL> 之后 html2canvas 能正常拍到。
   墨迹坐标本来就归一化到谱容器，所以图片按 100%/100% 拉满新盒子＝正确的变换：
   导出会按 max-content 重新排版，盒子变了，笔记跟着等比缩放，相对位置不变。
   返回 Promise，等图片解码完再让调用方去截图（data: URL 也不是同步可用的）。 */
function scoreInkPrepareExport(cloneRoot,liveRoot){
  if(!cloneRoot)return Promise.resolve();
  var clones=cloneRoot.querySelectorAll('.cecp-ink-layer');
  if(!clones.length)return Promise.resolve();
  var lives=(liveRoot||document).querySelectorAll('.cecp-ink-layer');
  var waits=[];
  for(var i=0;i<clones.length;i++){
    var c=clones[i],src=lives[i]||null,url='';
    if(src&&src.width&&src.height){
      try{url=src.toDataURL('image/png');}catch(_){url='';}
    }
    if(!url){                                   /* 没有墨迹就直接摘掉空画布 */
      if(c.parentNode)c.parentNode.removeChild(c);
      continue;
    }
    var img=document.createElement('img');
    img.alt='';
    img.style.cssText='position:absolute;inset:0;width:100%;height:100%;'
      +'object-fit:fill;pointer-events:none;';
    img.src=url;
    if(c.parentNode)c.parentNode.replaceChild(img,c);
    waits.push(img.decode?img.decode().catch(function(){}):Promise.resolve());
  }
  return Promise.all(waits);
}

function scoreInkTipBind(btn,label){
  var tip=document.getElementById('cecp-ink-tip');
  if(!tip){
    tip=document.createElement('div');
    tip.id='cecp-ink-tip';
    tip.style.cssText='position:fixed;z-index:100005;padding:5px 10px;border-radius:8px;'+
      'background:rgba(28,24,20,.92);color:#fff;font-size:12px;line-height:1.4;'+
      'pointer-events:none;opacity:0;transition:opacity .12s ease;white-space:nowrap;';
    document.body.appendChild(tip);
  }
  var showTimer=0,hideTimer=0;
  function show(){
    var r=btn.getBoundingClientRect();
    tip.textContent=label;
    tip.style.left=Math.max(6,Math.min(window.innerWidth-tip.offsetWidth-6,r.left+r.width/2-tip.offsetWidth/2))+'px';
    tip.style.top=(r.top-34<6?r.bottom+8:r.top-34)+'px';
    tip.style.opacity='1';
    clearTimeout(hideTimer);
    hideTimer=setTimeout(hide,2200);
  }
  function hide(){tip.style.opacity='0';}
  btn.addEventListener('mouseenter',function(){showTimer=setTimeout(show,350);});
  btn.addEventListener('mouseleave',function(){clearTimeout(showTimer);hide();});
  btn.addEventListener('touchstart',function(){showTimer=setTimeout(show,480);},{passive:true});
  btn.addEventListener('touchend',function(){clearTimeout(showTimer);},{passive:true});
  btn.addEventListener('touchmove',function(){clearTimeout(showTimer);},{passive:true});
}
/* ═══════════ CECP-SCORE-INK v1 END ═══════════ */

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
  eraserDot.innerHTML=icon('eraser',16);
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
  var BASS_STRING_MIDI=[28,33,38,43];
  /* 试听参数 */
  var STRUM_STAGGER_MS=48;      /* 吉他扫弦相邻弦触发间隔 */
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

  function bassPositionsFor(tones){
    var positions=[];
    BASS_STRING_MIDI.forEach(function(open,index){
      for(var fret=0;fret<=12;fret++){
        var midi=open+fret,tone=tones.find(function(note){return note.pc===midi%12;});
        if(tone)positions.push(Object.assign({},tone,{midi:midi,string:4-index,fret:fret}));
      }
    });
    return positions;
  }
  function bassPattern(options){
    var windowStart=-1,previous=null;
    for(var base=0;base<=9;base++){
      if(options.midis.every(function(midi){return options.positions.some(function(note){return note.midi===midi&&(note.fret===0||(note.fret>=base&&note.fret<=base+3));});})){windowStart=base;break;}
    }
    var notes=options.midis.map(function(midi){
      var candidates=options.positions.filter(function(note){return note.midi===midi&&(windowStart<0||note.fret===0||(note.fret>=windowStart&&note.fret<=windowStart+3));});
      function cost(note){return previous?Math.abs(note.fret-previous.fret)+Math.abs(note.string-previous.string)*1.5+note.fret*.1:note.fret;}
      candidates.sort(function(a,b){return cost(a)-cost(b);});previous=candidates[0];
      return Object.assign({},previous,{beats:options.beats});
    });
    var fretted=notes.filter(function(note){return note.fret>0;}),firstFret=Math.min.apply(null,fretted.map(function(note){return note.fret;}));
    notes.forEach(function(note){note.finger=note.fret?note.fret-firstFret+1:0;});
    return {id:options.id,label:options.label,description:options.description,notes:notes};
  }
  function bassFor(def,scaleMode){
    if(!def)return null;
    var anchor=def.bassNote||def.notes[0];
    var tones=def.notes.map(function(note){return {name:note.name,pc:note.pc,degree:note.degree,role:note.role};});
    if(def.bassNote){
      tones=tones.filter(function(note){return note.pc!==anchor.pc;});
      tones.unshift({name:anchor.name,pc:anchor.pc,degree:'低音',role:'bass'});
    }
    var minor=scaleMode==='minor'||(scaleMode!=='major'&&def.quality.intervals.indexOf(3)>=0);
    var intervals=minor?[0,3,5,7,10]:[0,2,4,7,9],degrees=minor?['1','b3','4','5','b7']:['1','2','3','5','6'];
    var scaleTones=intervals.map(function(interval,index){
      return {name:index?spellChordTone(def.root,interval,degrees[index],def.useFlat):def.root,pc:(def.rootPc+interval)%12,degree:degrees[index],role:index?'ext':'root'};
    });
    var positions=bassPositionsFor(tones),scalePositions=bassPositionsFor(scaleTones),allPositions=positions.concat(scalePositions);
    var low=28+(anchor.pc-28%12+12)%12;
    var upper=positions.map(function(note){return note.midi;}).filter(function(midi){
      return midi>low&&midi<low+12&&def.notes.some(function(note){return note.pc===midi%12;});
    }).filter(function(midi,index,list){return list.indexOf(midi)===index;}).sort(function(a,b){return a-b;});
    function pattern(id,label,description,midis,beats){
      return bassPattern({id:id,label:label,description:description,midis:midis,beats:beats,positions:allPositions});
    }
    var rootLow=28+(def.rootPc-28%12+12)%12;
    var pentatonic=[low,rootLow+intervals[1],rootLow+intervals[2],rootLow+intervals[3],rootLow+intervals[4],rootLow+intervals[3],rootLow+intervals[2],low];
    var scale={id:minor?'minor':'major',label:minor?'小调五声':'大调五声',tones:scaleTones,positions:scalePositions};
    var ascending=intervals.concat([12]).map(function(interval){return rootLow+interval;});
    scale.demos=[
      bassPattern({id:'scale-up',label:'五声上行示范',description:'一拍一个音，跟着亮点从低到高弹。',midis:ascending,beats:1,positions:scalePositions}),
      bassPattern({id:'scale-down',label:'五声下行示范',description:'一拍一个音，跟着亮点从高到低弹。',midis:ascending.slice().reverse(),beats:1,positions:scalePositions})
    ];
    return {anchor:{name:anchor.name,midi:low},positions:positions,scale:scale,patterns:[
      pattern('steady','稳拍低音','每拍一个低音，先把节奏弹稳。',[low,low,low,low],1),
      pattern('octave','八度变化','低音与高八度交替，保持相同节奏。',[low,low+12,low,low+12],1),
      pattern('fill','两拍和弦音加花','四个八分音符；句尾参考，下一拍回到伴奏。',[low,upper[0]||low,upper[1]||low+12,low+12],.5),
      pattern('pentatonic',scale.label+'加花','八个八分音符，四拍练习；首尾先稳住当前低音。',pentatonic,.5)
    ]};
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

  var SAMPLE_NOTES={piano:[['C2',36],['C3',48],['C4',60],['C5',72],['C6',84],['C7',96]],
    guitar:[['E2',40],['A2',45],['D3',50],['G3',55],['B3',59],['E4',64],['A4',69],['D5',74]],
    bass:[['E1',28],['A1',33],['D2',38],['G2',43],['C3',48],['G3',55]]};
  var SAMPLE_BASE=(function(){
    if(typeof document==='undefined')return './instrument-samples/';
    var script=new URL(document.currentScript&&document.currentScript.src||location.href);
    return new URL(script.pathname.indexOf('/musictool/')>=0?'../instrument-samples/':'./instrument-samples/',script).href;
  })();
  // Bundled FluidR3 samples keep playback local and work with the PWA offline cache.
  var AudioEngine={
    _ctx:null,_master:null,_bassVoices:new Set(),_voices:new Map(),_encoded:new Map(),_decoded:new Map(),
    _requests:{piano:0,guitar:0,bass:0},
    /** 懒初始化 AudioContext（必须由用户手势触发的调用链进入）。 */
    _ensure:function(){
      if(typeof window==='undefined')return null;
      var AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return null;
      if(!this._ctx){
        this._ctx=new AC();
        this._master=this._ctx.createDynamicsCompressor();
        this._master.threshold.value=-10;this._master.ratio.value=8;
        this._master.connect(this._ctx.destination);
      }
      if(this._ctx.state==='suspended'){try{this._ctx.resume().catch(function(){});}catch(e){}}
      return this._ctx;
    },
    prepare:function(instrument){
      var self=this;
      if(!SAMPLE_NOTES[instrument])return Promise.reject(new Error('Unknown instrument'));
      if(!this._encoded.has(instrument)){
        var pending=Promise.all(SAMPLE_NOTES[instrument].map(async function(sample){
          var response=await fetch(SAMPLE_BASE+instrument+'/'+sample[0]+'.mp3');
          if(!response.ok)throw new Error('Instrument sample unavailable: '+response.status);
          return {midi:sample[1],bytes:await response.arrayBuffer()};
        })).catch(function(error){self._encoded.delete(instrument);throw error;});
        this._encoded.set(instrument,pending);
      }
      return this._encoded.get(instrument);
    },
    _ready:function(instrument){
      var self=this;
      if(!this._decoded.has(instrument)){
        var pending=this.prepare(instrument).then(samples=>Promise.all(samples.map(async sample=>{
          var buffer=await self._ctx.decodeAudioData(sample.bytes.slice(0)),peak=0;
          for(var c=0;c<buffer.numberOfChannels;c++){
            var data=buffer.getChannelData(c);for(var i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
          }
          return {midi:sample.midi,buffer:buffer,level:1/Math.max(.25,peak)};
        }))).catch(function(error){self._decoded.delete(instrument);throw error;});
        this._decoded.set(instrument,pending);
      }
      return this._decoded.get(instrument);
    },
    _voice:function(instrument,event,when,samples,volume){
      var ctx=this._ctx,self=this;
      var sample=samples.reduce(function(best,item){return Math.abs(item.midi-event.midi)<Math.abs(best.midi-event.midi)?item:best;});
      var source=ctx.createBufferSource(),gain=ctx.createGain(),rate=Math.pow(2,(event.midi-sample.midi)/12);
      var duration=Math.min(event.duration,sample.buffer.duration/rate),level=volume*sample.level;
      source.buffer=sample.buffer;source.playbackRate.value=rate;
      gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(level,when+.004);
      gain.gain.setValueAtTime(level,when+Math.max(.005,duration-.07));gain.gain.linearRampToValueAtTime(.0001,when+duration);
      source.connect(gain);gain.connect(this._master);
      this._voices.set(source,{gain:gain,instrument:instrument});
      if(instrument==='bass')this._bassVoices.add(source);
      source.onended=function(){source.disconnect();gain.disconnect();self._voices.delete(source);self._bassVoices.delete(source);};
      source.start(when);source.stop(when+duration+.005);
    },
    stop:function(instrument){
      this._requests[instrument]++;
      if(instrument==='bass'&&this._bassFrame){cancelAnimationFrame(this._bassFrame);this._bassFrame=null;}
      var now=this._ctx?this._ctx.currentTime:0;
      this._voices.forEach((voice,source)=>{
        if(voice.instrument!==instrument)return;
        voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(.0001,now,.004);
        try{source.stop(now+.025);}catch(e){}
        this._voices.delete(source);this._bassVoices.delete(source);
      });
    },
    stopAll:function(){['piano','guitar','bass'].forEach(instrument=>this.stop(instrument));},
    _watchBass:function(events,start,token,options){
      var self=this,last=-1,end=events[events.length-1].offset+events[events.length-1].duration;
      function tick(){
        if(token!==self._requests.bass)return;
        var elapsed=self._ctx.currentTime-start,index=-1;
        for(var i=0;i<events.length;i++)if(events[i].offset<=elapsed)index=i;
        if(index>=0&&index!==last){last=index;if(options.onNote)options.onNote(events[index],index,events.length);}
        if(elapsed>=end){self._bassFrame=null;if(options.onEnd)options.onEnd();return;}
        self._bassFrame=requestAnimationFrame(tick);
      }
      this._bassFrame=requestAnimationFrame(tick);
    },
    _play:function(instrument,events,options){
      var ctx=this._ensure(),self=this;options=options||{};
      if(!ctx||!events.length)return false;
      this.stopAll();var token=this._requests[instrument];
      this._ready(instrument).then(function(samples){
        if(token!==self._requests[instrument])return;
        if(ctx.state!=='running')throw new Error('Audio context unavailable');
        var when=ctx.currentTime+.04,volume=instrument==='piano'?.4/Math.sqrt(events.length):instrument==='guitar'?.28:.45;
        events.forEach(function(event){self._voice(instrument,event,when+event.offset,samples,volume);});
        if(options.onStart)options.onStart();
        if(instrument==='bass')self._watchBass(events,when,token,options);
      }).catch(function(error){
        if(token!==self._requests[instrument])return;
        self.stop(instrument);if(options.onError)options.onError(error);
      });
      return true;
    },
    /**
     * 钢琴式播放：组成音同时触发。
     * @param {number[]} midis MIDI 音高列表
     * @returns {boolean} 环境不支持 Web Audio 时返回 false
     */
    playChord:function(midis,options){
      return this._play('piano',(midis||[]).map(midi=>({midi:midi,offset:0,duration:2.8})),options);
    },
    /**
     * 吉他扫弦：各弦按 STRUM_STAGGER_MS 间隔依次触发。
     * @param {number[]} midis 低音弦->高音弦的 MIDI 列表
     * @returns {number[]} 各音相对触发延时（ms），供 UI 同步动画；不支持时返回 []
     */
    strumGuitar:function(midis,options){
      var events=(midis||[]).map((midi,index)=>({midi:midi,offset:index*STRUM_STAGGER_MS/1000,duration:2.2}));
      return this._play('guitar',events,options)?events.map(event=>event.offset*1000):[];
    },
    stopBass:function(){
      this.stop('bass');
    },
    playBass:function(notes,bpm,options){
      var beat=60/Math.max(40,Math.min(180,Number(bpm)||90)),offset=0;
      var events=(notes||[]).map(function(note){
        var duration=(note.beats||1)*beat,event=Object.assign({},note,{offset:offset,duration:duration});offset+=duration;return event;
      });
      return this._play('bass',events,options);
    }
  };

  /* 对外 API（DOM 相关的 open/close 在下方 DOM 段里再挂上） */
  var API={
    version:VERSION,
    parseChord:parseChord,
    getChord:getChord,
    guitarPositionsFor:guitarPositionsFor,
    bassFor:bassFor,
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
      ['--ce-solid-bg',['--bg'],'bg'],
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
        'background:linear-gradient(var(--ce-bg),var(--ce-bg)),var(--ce-solid-bg);color:var(--ce-text);border:1px solid var(--ce-border-md);border-bottom:none;'+
        'border-radius:18px 18px 0 0;box-shadow:0 -18px 60px rgba(0,0,0,.22);'+
        'padding:10px 20px calc(22px + var(--ml-safe-bottom));'+
        'transition:transform .24s cubic-bezier(.32,.72,.28,1);pointer-events:none}'+
      ':host(.open) .backdrop{opacity:1;pointer-events:auto}'+
      ':host(.open) .sheet{transform:translate(-50%,0);pointer-events:auto}'+
      '.grab{width:38px;height:4px;border-radius:2px;background:var(--ce-border-md);margin:2px auto 12px}'+
      '.head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding-right:38px}'+
      '.name{font-size:30px;font-weight:700;line-height:1.1}'+
      '.qual{font-size:13px;color:var(--ce-text2)}'+
      '.close{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:10px;'+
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
      '.play{width:36px;height:36px;flex-shrink:0;border-radius:10px;border:1px solid var(--ce-border-md);cursor:pointer;'+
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
      '.sample-credit{font-size:10px;color:var(--ce-text3);margin:18px 0 0}.sample-credit a{color:inherit}'+
      '[hidden]{display:none!important}button,input{font:inherit}button:focus-visible,input:focus-visible{outline:2px solid var(--ce-accent);outline-offset:3px}'+
      '.instruments{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:18px;padding:4px;border:1px solid var(--ce-border);border-radius:12px;background:var(--ce-bg2)}'+
      '.instrument{min-height:42px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--ce-text2);cursor:pointer;font-size:14px;font-weight:600}'+
      '.instrument[aria-selected=true]{border-color:var(--ce-border-md);background:var(--ce-bg);color:var(--ce-accent)}'+
      '.bass-hint,.bass-status,.pattern-desc{font-size:12px;line-height:1.6;color:var(--ce-text2);margin:8px 0}.bass-status{min-height:20px}'+
      '.bass-scroll{overflow-x:auto;padding:10px 0;border:1px solid var(--ce-border);border-radius:12px;background:var(--ce-bg2)}'+
      '.bass-board{display:grid;grid-template-columns:26px repeat(13,minmax(30px,1fr));grid-auto-rows:38px;align-items:center;justify-items:center;min-width:440px;padding:0 8px}'+
      '.fret-label,.string-label{font-size:11px;color:var(--ce-text3)}.string-label{font-weight:700;color:var(--ce-text2)}'+
      '.bass-cell{box-sizing:border-box;width:100%;height:38px;display:flex;align-items:center;justify-content:center;background:linear-gradient(transparent calc(50% - .5px),var(--ce-border-md) 50%,transparent calc(50% + .5px));border-right:1px solid var(--ce-border)}'+
      '.bass-dot{width:28px;height:28px;padding:0;border:1px solid var(--ce-border-md);border-radius:8px;background:var(--ce-bg);color:var(--ce-text);cursor:pointer;font-size:11px;font-weight:600}'+
      '.bass-dot.root,.bass-dot.bass{color:var(--ce-accent);border-color:var(--ce-accent)}.bass-dot.bass{border-width:2px}.bass-dot.third{color:var(--ce-third)}.bass-dot.ext{color:var(--ce-ext)}'+
      '.bass-dot{position:relative}.bass-dot.is-playing{background:var(--ce-accent);border-color:var(--ce-accent);color:var(--ce-bg);box-shadow:0 0 0 4px var(--ce-accent-soft)}.bass-dot.is-playing:after{content:attr(data-step);position:absolute;right:-7px;top:-9px;min-width:14px;height:14px;line-height:14px;border-radius:5px;background:var(--ce-text);color:var(--ce-solid-bg);font-size:9px}'+
      '.bass-demo{padding:12px;border:1px solid var(--ce-border);border-radius:12px;background:var(--ce-bg2);margin:12px 0}.bass-demo-actions{display:flex;gap:6px;flex-wrap:wrap}.bass-demo-actions button{min-height:38px;padding:6px 12px;border:1px solid var(--ce-border-md);border-radius:9px;background:var(--ce-bg);color:var(--ce-text);cursor:pointer;font-size:12px}.bass-demo-actions button:first-child{color:var(--ce-accent);border-color:var(--ce-accent)}'+
      '.bass-now{font-size:13px;line-height:1.6;min-height:22px;margin:10px 0 0;color:var(--ce-text)}.bass-demo-steps{list-style:none;padding:0;margin:10px 0 0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}.bass-demo-steps button{width:100%;min-height:52px;padding:6px 2px;border:1px solid var(--ce-border);border-radius:8px;background:var(--ce-bg);color:var(--ce-text);cursor:pointer}.bass-demo-steps b{display:block;font-size:12px}.bass-demo-steps small{display:block;font-size:10px;color:var(--ce-text2);margin-top:4px}.bass-demo-steps [aria-current=step]{border-color:var(--ce-accent);background:var(--ce-accent-soft)}.audio-status{font-size:12px;color:var(--ce-text2);line-height:1.5}.audio-status:empty{display:none}'+
      '.bass-controls{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:18px}.bass-controls label{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ce-text2)}'+
      '.bass-controls input{width:110px;accent-color:var(--ce-accent)}.bass-controls output{min-width:58px;font-variant-numeric:tabular-nums}'+
      '.bass-map-controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:12px 0}.bass-map-controls button,.bass-map-controls select{min-height:36px;padding:5px 10px;border:1px solid var(--ce-border-md);border-radius:9px;background:var(--ce-bg2);color:var(--ce-text2);font-size:12px;cursor:pointer}.bass-map-controls select{-webkit-appearance:none;appearance:none;padding-right:26px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 viewBox=%270 0 16 16%27 fill=%27none%27 stroke=%27%238a857e%27 stroke-width=%271.5%27%3E%3Cpath d=%27m4 6 4 4 4-4%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 8px center}.bass-map-controls button[aria-pressed=true]{color:var(--ce-accent);border-color:var(--ce-accent)}.bass-map-controls select{margin-left:auto}.bass-scale-notes{font-size:12px;color:var(--ce-text2);line-height:1.6}'+
      '.patterns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.pattern{border:1px solid var(--ce-border);border-radius:12px;background:var(--ce-bg2);padding:12px;min-width:0}'+
      '.pattern-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:600}.pattern-notes{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;list-style:none;padding:0;margin:12px 0 0;text-align:center}'+
      '.pattern-notes b{display:block;color:var(--ce-text);font-size:15px}.pattern-notes small{display:block;font-size:10px;color:var(--ce-text3);margin-top:4px}.bass-stop{border:1px solid var(--ce-border-md);border-radius:9px;background:var(--ce-bg2);color:var(--ce-text2);min-height:36px;padding:4px 12px;cursor:pointer}'+
      '@media(prefers-reduced-motion:reduce){.sheet,.backdrop,.play{transition:none}}'+
      '@media (max-width:480px){.name{font-size:26px}.gcard{flex-basis:138px}.patterns{grid-template-columns:1fr}.bass-demo-steps{grid-template-columns:repeat(3,minmax(0,1fr))}}';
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
        this._instrument='piano';this._bassBpm=90;this._bassView='chord';this._bassScale='auto';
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
            '<div class="instruments" role="tablist" aria-label="选择乐器">'+
              '<button type="button" class="instrument" role="tab" id="ce-tab-piano" data-instrument="piano" aria-controls="ce-panel-piano" aria-selected="true">钢琴</button>'+
              '<button type="button" class="instrument" role="tab" id="ce-tab-guitar" data-instrument="guitar" aria-controls="ce-panel-guitar" aria-selected="false" tabindex="-1">吉他</button>'+
              '<button type="button" class="instrument" role="tab" id="ce-tab-bass" data-instrument="bass" aria-controls="ce-panel-bass" aria-selected="false" tabindex="-1">贝斯</button></div>'+
            '<p class="audio-status" role="status" aria-live="polite"></p>'+
            '<div class="sec" id="ce-panel-piano" role="tabpanel" aria-labelledby="ce-tab-piano"><div class="sec-h"><span class="sec-t">钢琴</span>'+
              '<button class="play piano-play" aria-label="钢琴试听">'+PLAY_SVG+'</button></div>'+
              '<div class="piano-card"><chord-piano></chord-piano></div></div>'+
            '<div class="sec" id="ce-panel-guitar" role="tabpanel" aria-labelledby="ce-tab-guitar" hidden><div class="sec-h"><span class="sec-t">吉他把位</span></div>'+
              '<div class="gwrap"></div><div class="gempty" hidden>该和弦性质的吉他把位暂未收录，可参考上方钢琴组成音。</div></div>'+
            '<div class="sec" id="ce-panel-bass" role="tabpanel" aria-labelledby="ce-tab-bass" hidden>'+
              '<div class="sec-h"><span class="sec-t">四弦贝斯 · E A D G</span></div>'+
              '<p class="bass-hint bass-summary"></p><div class="bass-map-controls"><button type="button" data-bass-view="chord" aria-pressed="true">和弦音</button><button type="button" data-bass-view="pentatonic" aria-pressed="false">五声音阶</button><select class="bass-scale" aria-label="五声音阶类型"><option value="auto">跟随和弦</option><option value="major">大调五声</option><option value="minor">小调五声</option></select></div><p class="bass-scale-notes"></p>'+
              '<div class="bass-stage"><div class="bass-demo"><div class="bass-demo-actions"><button type="button" data-demo="scale-up">上行示范</button><button type="button" data-demo="scale-down">下行示范</button><button type="button" data-demo="step">单步跟弹</button></div><p class="bass-now">选择示范，跟着指板上的亮点弹。</p><ol class="bass-demo-steps" aria-label="示范弹奏顺序"></ol></div><div class="bass-scroll"><div class="bass-board" role="group" aria-label="贝斯指板"></div></div></div>'+
              '<p class="bass-hint">上方是细弦 G，下方是粗弦 E。横向查看 0–12 品，点音名试听。</p>'+
              '<p class="bass-hint">左手 1 食指、2 中指、3 无名指、4 小指；右手食指与中指交替拨弦。先慢速跟亮点，再逐渐提速。</p>'+
              '<div class="bass-controls"><span class="sec-t">伴奏与加花</span><label>速度 <input class="bass-tempo" type="range" min="50" max="150" step="5" value="90" aria-label="贝斯试听速度"><output>90 BPM</output></label><button type="button" class="bass-stop">停止试听</button></div>'+
              '<div class="patterns"></div><p class="bass-hint">这些是练习示例，并非原版编配；加花放在乐句空隙，优先跟稳鼓点。</p><p class="bass-status" role="status" aria-live="polite"></p></div>'+
            '<p class="sample-credit">音色：FluidR3 / Frank Wen · <a href="'+SAMPLE_BASE+'LICENSE.txt" target="_blank" rel="noopener">CC BY 3.0</a></p>'+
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
          tabs:this._shadow.querySelector('.instruments'),
          board:this._shadow.querySelector('.bass-board'),
          patterns:this._shadow.querySelector('.patterns'),
          bassSummary:this._shadow.querySelector('.bass-summary'),
          bassScaleNotes:this._shadow.querySelector('.bass-scale-notes'),
          bassTempo:this._shadow.querySelector('.bass-tempo'),
          bassStatus:this._shadow.querySelector('.bass-status'),
          bassNow:this._shadow.querySelector('.bass-now'),
          demoSteps:this._shadow.querySelector('.bass-demo-steps'),
          audioStatus:this._shadow.querySelector('.audio-status'),
          close:this._shadow.querySelector('.close')
        };
        this._els.backdrop.addEventListener('click',function(){self.close();});
        this._els.close.addEventListener('click',function(){self.close();});
        this._els.tabs.addEventListener('click',function(e){var tab=e.target.closest('[data-instrument]');if(tab)self._selectInstrument(tab.dataset.instrument);});
        this._els.tabs.addEventListener('keydown',function(e){
          if(['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key)<0)return;
          var tabs=Array.from(self._els.tabs.children),index=tabs.indexOf(e.target);
          if(index<0)return;
          e.preventDefault();index=e.key==='Home'?0:e.key==='End'?2:(index+(e.key==='ArrowRight'?1:2))%3;
          self._selectInstrument(tabs[index].dataset.instrument);tabs[index].focus();
        });
        this._els.board.addEventListener('click',function(e){
          var button=e.target.closest('[data-midi]');
          if(button)self._previewBass([{midi:Number(button.dataset.midi),string:Number(button.dataset.string),fret:Number(button.dataset.fret),name:button.textContent,beats:1}],button.getAttribute('aria-label'));
        });
        this._els.patterns.addEventListener('click',function(e){
          var button=e.target.closest('[data-pattern]');
          var pattern=button&&self._bassModel.patterns.find(function(item){return item.id===button.dataset.pattern;});
          if(pattern)self._previewBass(pattern.notes,pattern.label,{pentatonic:pattern.id==='pentatonic'});
        });
        this._shadow.querySelector('.bass-demo-actions').addEventListener('click',function(e){
          var button=e.target.closest('[data-demo]');if(!button)return;
          if(button.dataset.demo==='step'){self._stepBass();return;}
          var demo=self._bassModel.scale.demos.find(function(item){return item.id===button.dataset.demo;});
          self._previewBass(demo.notes,demo.label,{pentatonic:true});
        });
        this._els.demoSteps.addEventListener('click',function(e){
          var button=e.target.closest('[data-step-index]');if(button)self._stepBass(Number(button.dataset.stepIndex));
        });
        this._els.bassTempo.addEventListener('input',function(){
          self._stopBass();self._bassBpm=Number(this.value);this.nextElementSibling.textContent=this.value+' BPM';
        });
        this._shadow.querySelector('.bass-map-controls').addEventListener('click',function(e){
          var button=e.target.closest('[data-bass-view]');
          if(button){self._stopBass();self._bassView=button.dataset.bassView;self._renderBass(self._store.getState().entry.def);}
        });
        this._shadow.querySelector('.bass-scale').addEventListener('change',function(){
          self._stopBass();self._bassScale=this.value;self._renderBass(self._store.getState().entry.def);
        });
        this._shadow.querySelector('.bass-stop').addEventListener('click',function(){self._stopBass();});
        this._onKey=function(e){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();self.close();}};
        this._els.pianoPlay.addEventListener('click',function(){
          var st=self._store.getState();
          if(!st.entry)return;
          self._els.audioStatus.textContent='正在准备钢琴音色…';
          if(!AudioEngine.playChord(st.entry.def.pianoMidis,{
            onStart:function(){self._els.audioStatus.textContent='';self._els.piano.flash(st.entry.def.pianoMidis);},
            onError:function(){self._els.audioStatus.textContent='音色未能加载，请点击试听重试。';}
          }))self._els.audioStatus.textContent='此浏览器暂时无法试听。';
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
        this._stopBass();
        syncThemeVars(this);
        this._store.setState({entry:entry,visible:true});
        window.addEventListener('keydown',this._onKey,true);
        this.dispatchEvent(new CustomEvent('chord-open',{detail:entry.def.symbol}));
        return true;
      }
      /** 关闭面板。 */
      close(){
        if(!this._store.getState().visible)return;
        this._stopBass();
        AudioEngine.stopAll();
        this._store.setState({visible:false});
        window.removeEventListener('keydown',this._onKey,true);
        this.dispatchEvent(new CustomEvent('chord-close',{detail:null}));
      }
      _stopBass(){
        AudioEngine.stopBass();this._bassStepIndex=-1;
        this._els.board.querySelectorAll('.is-playing').forEach(note=>note.classList.remove('is-playing'));
        this._els.demoSteps.querySelectorAll('[aria-current]').forEach(step=>step.removeAttribute('aria-current'));
        this._els.bassStatus.textContent='';
        this._els.bassNow.textContent='选择示范，跟着指板上的亮点弹。';
      }
      _previewBass(notes,label,options){
        options=options||{};this._stopBass();
        this._bassLesson=options.sequence||notes;
        if(options.pentatonic)this._bassView='pentatonic';
        this._renderBassBoard(notes);this._renderBassSteps(this._bassLesson);
        this._shadow.querySelector('.bass-stage').scrollIntoView({block:'nearest'});
        this._els.bassStatus.textContent='正在准备贝斯音色…';
        try{
          if(!AudioEngine.playBass(notes,this._bassBpm,{
            onStart:()=>{this._els.bassStatus.textContent='正在示范：'+label;},
            onNote:(note,index)=>this._showBassNote(note,index+(options.stepOffset||0),this._bassLesson.length),
            onEnd:()=>{this._els.bassStatus.textContent='示范结束，可单步跟弹或重新播放。';},
            onError:()=>{this._els.bassStatus.textContent='音色未能加载，请点击示范重试。';}
          })){this._els.bassStatus.textContent='暂时无法试听，请检查浏览器声音权限。';return;}
        }catch(e){this._els.bassStatus.textContent='试听未能播放，请重试。';}
      }
      _stepBass(index){
        var notes=this._bassLesson||this._bassModel.scale.demos[0].notes;
        if(index==null)index=((this._bassStepIndex??-1)+1)%notes.length;
        this._previewBass([notes[index]],'单步跟弹',{sequence:notes,stepOffset:index,pentatonic:this._bassView==='pentatonic'});
      }
      _showBassNote(note,index,total){
        this._bassStepIndex=index;
        this._els.board.querySelectorAll('.is-playing').forEach(dot=>dot.classList.remove('is-playing'));
        var dot=this._els.board.querySelector('[data-string="'+note.string+'"][data-fret="'+note.fret+'"]');
        if(dot){
          dot.classList.add('is-playing');dot.dataset.step=index+1;
          var scroll=this._els.board.parentElement,box=dot.getBoundingClientRect(),view=scroll.getBoundingClientRect();
          if(box.left<view.left+10)scroll.scrollLeft-=view.left+10-box.left;
          else if(box.right>view.right-10)scroll.scrollLeft+=box.right-view.right+10;
        }
        this._els.demoSteps.querySelectorAll('button').forEach((step,i)=>{if(i===index)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');});
        this._els.bassNow.textContent='第 '+(index+1)+' / '+total+' 音：'+note.name+' · 第'+note.string+'弦 '+(note.fret?note.fret+'品':'空弦')+(note.finger>0&&note.finger<=4?' · 左手'+note.finger+'指':'');
      }
      _renderBassSteps(notes){
        this._els.demoSteps.replaceChildren();
        notes.forEach((note,index)=>{
          var step=document.createElement('li'),button=document.createElement('button');button.type='button';button.dataset.stepIndex=index;
          button.innerHTML='<b></b><small></small>';button.querySelector('b').textContent=(index+1)+'. '+note.name;
          button.querySelector('small').textContent=note.string+'弦'+(note.fret?note.fret+'品':'空弦');
          button.setAttribute('aria-label','跟弹第'+(index+1)+'音 '+note.name+' 第'+note.string+'弦 '+(note.fret?note.fret+'品':'空弦'));
          step.appendChild(button);this._els.demoSteps.appendChild(step);
        });
      }
      _selectInstrument(instrument){
        this._stopBass();AudioEngine.stopAll();this._instrument=instrument;this._els.audioStatus.textContent='';
        AudioEngine.prepare(instrument).catch(function(){});
        Array.from(this._els.tabs.children).forEach(tab=>{
          var selected=tab.dataset.instrument===instrument;
          tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
          this._shadow.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
        });
        if(instrument==='bass'&&this._store.getState().entry)this._renderBass(this._store.getState().entry.def);
      }
      _renderBass(def){
        var bass=this._bassModel=bassFor(def,this._bassScale);
        this._bassLesson=bass.scale.demos[0].notes;
        this._shadow.querySelectorAll('[data-bass-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bassView===this._bassView)));
        this._els.bassScaleNotes.textContent=def.root+' '+bass.scale.label+'：'+bass.scale.tones.map(function(note){return note.name;}).join(' · ')+(def.quality.intervals.indexOf(7)<0?'；此和弦含变化音，伴奏时优先参考和弦音。':'');
        this._els.bassSummary.textContent='当前低音 '+bass.anchor.name+(def.bassNote?' · '+def.symbol+' 先弹斜杠后的 '+bass.anchor.name:' · 优先稳住根音')+'，其余圆点是和弦音。';
        this._renderBassBoard();this._renderBassSteps(this._bassLesson);
        this._renderBassPatterns(bass);
      }
      _renderBassBoard(extraNotes){
        var bass=this._bassModel,board=this._els.board;
        var positions=(this._bassView==='pentatonic'?bass.scale.positions:bass.positions).concat(extraNotes||[]);
        this._shadow.querySelectorAll('[data-bass-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bassView===this._bassView)));
        board.replaceChildren();
        for(var fret=-1;fret<=12;fret++){
          var label=document.createElement('span');label.className='fret-label';label.textContent=fret<0?'':String(fret);board.appendChild(label);
        }
        for(var string=1;string<=4;string++){
          var name=document.createElement('span');name.className='string-label';name.textContent=['G','D','A','E'][string-1];board.appendChild(name);
          for(var f=0;f<=12;f++){
            var cell=document.createElement('span');cell.className='bass-cell';
            var note=positions.find(function(position){return position.string===string&&position.fret===f;});
            if(note){
              var button=document.createElement('button');button.type='button';button.className='bass-dot '+note.role;button.textContent=note.name;button.dataset.midi=note.midi;
              button.dataset.string=string;button.dataset.fret=f;
              button.setAttribute('aria-label',note.name+' · 第'+string+'弦 '+(f?f+'品':'空弦'));cell.appendChild(button);
            }
            board.appendChild(cell);
          }
        }
      }
      _renderBassPatterns(bass){
        this._els.patterns.replaceChildren();
        bass.patterns.forEach(pattern=>{
          var card=document.createElement('div');card.className='pattern';
          card.innerHTML='<div class="pattern-head"><span></span><button type="button" class="play">'+PLAY_SVG+'</button></div><ol class="pattern-notes"></ol><p class="pattern-desc"></p>';
          card.querySelector('.pattern-head span').textContent=pattern.label;
          var play=card.querySelector('button');play.dataset.pattern=pattern.id;play.setAttribute('aria-label','贝斯试听 '+pattern.label);
          pattern.notes.forEach(function(note){
            var step=document.createElement('li');step.innerHTML='<b></b><small></small>';
            step.querySelector('b').textContent=note.name;step.querySelector('small').textContent=note.string+'弦'+(note.fret?note.fret+'品':'空弦');card.querySelector('ol').appendChild(step);
          });
          card.querySelector('.pattern-desc').textContent=pattern.description;this._els.patterns.appendChild(card);
        });
      }
      _render(state){
        var els=this._els,self=this;
        this.classList.toggle('open',!!state.visible);
        if(!state.entry||!state.visible)return;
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
              self._els.audioStatus.textContent='正在准备吉他音色…';
              AudioEngine.strumGuitar(pos.midis,{
                onStart:function(){self._els.audioStatus.textContent='';diagram.flashStrings(pos.midis.map(function(_,index){return index*STRUM_STAGGER_MS;}));},
                onError:function(){self._els.audioStatus.textContent='音色未能加载，请点击试听重试。';}
              });
            });
            meta.appendChild(label);
            meta.appendChild(btn);
            card.appendChild(diagram);
            card.appendChild(meta);
            els.gwrap.appendChild(card);
            diagram.setPosition(pos);
          })(positions[p]);
        }
        this._selectInstrument(this._instrument);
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

  /* 手机 PWA 锁竖屏。两条腿：manifest 的 "orientation":"portrait"（Android 装成 PWA 后生效，
     但**改了 manifest 要重装/等 Chrome 刷新才认**），以及这里的 Screen Orientation API。
     lock() 只有在「已安装的 standalone PWA」或全屏下才允许，浏览器普通标签页会直接 reject，
     所以要在 DOM ready / 可见 / 首次交互后各试一次。失败原因记在 window.__mlOrientLock 便于排查。
     ⚠️ iOS Safari 两者都不支持，iPhone 上仍会跟着系统转，网页端无解。 */
  (function lockPortrait(){
    var done=false;
    function why(v){ try{ window.__mlOrientLock=v; }catch(e){} }
    function attempt(tag){
      if(done) return;
      var so=window.screen&&window.screen.orientation;
      if(!so||typeof so.lock!=='function'){ why('unsupported@'+tag); return; }
      try{
        so.lock('portrait').then(function(){ done=true; why('locked@'+tag); },
                                 function(err){ why((err&&err.name||'reject')+'@'+tag); });
      }catch(e){ why((e&&e.name||'throw')+'@'+tag); }
    }
    attempt('init');
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){attempt('domready');});
    document.addEventListener('visibilitychange',function(){ if(!document.hidden) attempt('visible'); });
    ['pointerdown','touchstart'].forEach(function(ev){
      document.addEventListener(ev,function once(){ attempt('gesture'); document.removeEventListener(ev,once); },{once:true,passive:true});
    });
  })();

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
/* ═══════════ CECP-SCORE-ZOOM v1 BEGIN ═══════════
   全屏图片式查看器: 双指捏合缩放、拖动平移、点空白退出, 跟微信点图片一样。两种内容用同一套手势:
     ① 移调谱(.sw-lb-zoomable): 点谱 -> 克隆谱 DOM 放大(矢量, 放多大都清晰); 谱内点和弦照弹指法图
        (和弦点击是 CECP-CHORD-ENGINE 挂 document 的委托, 克隆后照样命中)。document 委托自动接管。
     ② 原图图片: 宿主调 window.CecpZoom.openImage(list, idx) 打开; 带上一张/下一张。
   本块在以下文件中逐字节相同(权威版本 = shared/score-zoom.js): musiclib/musiclib.js / youth-engine.js
   修改流程: 先改 shared/score-zoom.js, 再同步两处, diff 校验一致。
   自包含: 自注入 CSS + 懒建遮罩; z-index 2147481000 压在和弦图之下(点和弦时指法图弹在放大层之上)。
   谱样式在宿主里带作用域(musiclib 是 #music-library .prev-row, youth 全局), 故"谱"模式把遮罩挂进源谱的作用域根;
   "图片"模式无此依赖, 挂 body。量尺寸必须在 display 打开之后(display:none 量出来是 0)。 */
(function(){
  if(typeof document==='undefined'||window.__cecpScoreZoom)return;
  window.__cecpScoreZoom=true;
  var overlay=null,content=null,prevBtn=null,nextBtn=null,countEl=null;
  var mode='node',imgList=[],imgIdx=0,nodeList=[],nodeIdx=0,lastClose=0;
  var s=1,tx=0,ty=0,minS=1,maxS=4,natW=1,natH=1;
  var pts={},pinch=null,pan=null,down=null,dragged=false;
  function injectCss(){
    if(document.getElementById('cecp-scorezoom-css'))return;
    var st=document.createElement('style');st.id='cecp-scorezoom-css';
    st.textContent=[
      '#cecp-scorezoom{position:fixed;inset:0;z-index:2147481000;display:none;overflow:hidden;background:var(--bg,#0b0f16);touch-action:none;cursor:zoom-out;-webkit-user-select:none;user-select:none;}',
      '#cecp-scorezoom.open{display:block;}',
      '#cecp-scorezoom .czoom-content{position:absolute;top:0;left:0;transform-origin:0 0;will-change:transform;width:max-content;padding:16px;box-sizing:border-box;}',
      '#cecp-scorezoom .czoom-content.czoom-img{padding:0;}',
      '#cecp-scorezoom .czoom-content.czoom-img img{display:block;max-width:none;}',
      '#cecp-scorezoom .czoom-nav{position:fixed;top:50%;transform:translateY(-50%);width:44px;height:66px;border:none;border-radius:12px;background:rgba(0,0,0,.34);color:#fff;font-size:30px;line-height:1;cursor:pointer;z-index:3;display:none;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;}',
      '#cecp-scorezoom .czoom-prev{left:10px;}#cecp-scorezoom .czoom-next{right:10px;}',
      '#cecp-scorezoom .czoom-count{position:fixed;top:calc(14px + var(--ml-safe-top));left:0;right:0;text-align:center;font-size:13px;letter-spacing:1px;color:rgba(255,255,255,.62);font-family:"Noto Sans SC",sans-serif;pointer-events:none;display:none;z-index:3;}',
      '#cecp-scorezoom .czoom-hint{position:fixed;left:0;right:0;bottom:calc(12px + var(--ml-safe-bottom));text-align:center;font-size:12px;letter-spacing:1px;color:var(--text3,rgba(140,140,150,.72));font-family:"Noto Sans SC",sans-serif;pointer-events:none;}',
      '.sw-lb-zoomable{cursor:zoom-in;}'
    ].join('');
    (document.head||document.documentElement).appendChild(st);
  }
  function apply(){content.style.transform='translate('+tx+'px,'+ty+'px) scale('+s+')';}
  function clampPan(){
    var vw=window.innerWidth,vh=window.innerHeight,w=natW*s,h=natH*s;
    if(w<=vw)tx=(vw-w)/2; else tx=Math.min(0,Math.max(vw-w,tx));
    if(h<=vh)ty=(vh-h)/2; else ty=Math.min(12,Math.max(vh-h-12,ty));
  }
  function ensure(){
    if(overlay)return; injectCss();
    overlay=document.createElement('div');overlay.id='cecp-scorezoom';
    overlay.innerHTML='<div class="czoom-content sw-lb"></div>'+
      '<button class="czoom-nav czoom-prev" type="button" aria-label="上一张">‹</button>'+
      '<button class="czoom-nav czoom-next" type="button" aria-label="下一张">›</button>'+
      '<div class="czoom-count"></div>'+
      '<div class="czoom-hint">双指缩放 · 拖动平移 · 点空白退出</div>';
    content=overlay.querySelector('.czoom-content');
    prevBtn=overlay.querySelector('.czoom-prev');nextBtn=overlay.querySelector('.czoom-next');countEl=overlay.querySelector('.czoom-count');
    prevBtn.addEventListener('click',function(e){e.stopPropagation();nav(-1);});
    nextBtn.addEventListener('click',function(e){e.stopPropagation();nav(1);});
    bind();
  }
  function isOpen(){return overlay&&overlay.classList.contains('open');}
  function fitAndCenter(){
    content.style.transform='none';
    natW=content.offsetWidth||content.scrollWidth||1;
    natH=content.offsetHeight||content.scrollHeight||1;
    var vw=window.innerWidth,vh=window.innerHeight;
    if(mode==='image'){var f=Math.min((vw-16)/natW,(vh-64)/natH);if(!(f>0))f=1;f=Math.min(3,f);minS=f;s=f;maxS=f*4;}
    else{minS=Math.min(1,(vw-8)/natW);s=Math.max(minS,Math.min(2.4,(vw-8)/natW));maxS=Math.max(minS*4,s*4);}
    tx=0;ty=(mode==='image'?0:12);clampPan();apply();
  }
  function updateNav(){
    var total=mode==='image'?imgList.length:nodeList.length;
    var idx=mode==='image'?imgIdx:nodeIdx;
    var multi=total>1;
    prevBtn.style.display=multi?'flex':'none';nextBtn.style.display=multi?'flex':'none';
    countEl.style.display=total?'block':'none';
    if(total)countEl.textContent=(idx+1)+' / '+total;
  }
  function renderNode(pg){
    content.className='czoom-content czoom-paper';
    content.innerHTML=pg.outerHTML;
    var innerPage=content.querySelector('.sw-page,.ml-staff-page');
    if(innerPage){innerPage.hidden=false;innerPage.removeAttribute('hidden');innerPage.style.margin='0';}
    var zls=content.querySelectorAll('.sw-lb-zoomable');
    for(var zi=0;zi<zls.length;zi++)zls[zi].classList.remove('sw-lb-zoomable');
    var inks=content.querySelectorAll('.cecp-ink-layer');
    for(var ii=0;ii<inks.length;ii++)inks[ii].parentNode.removeChild(inks[ii]);
  }
  function open(src){                                   // 谱模式
    ensure();
    var root=(src.closest&&src.closest('#music-library,#ym-root'))||document.body;
    if(overlay.parentNode!==root)root.appendChild(overlay);
    mode='node';imgList=[];nodeList=[];nodeIdx=0;
    var pg=src.closest&&src.closest('.sw-page,.ml-staff-page');
    if(pg){
      var pagesHost=pg.closest&&pg.closest('.sw-pages-host,.ml-staff-surface');
      if(pagesHost){
        var selector=pg.classList.contains('ml-staff-page')?'.ml-staff-page':'.sw-page';
        nodeList=Array.prototype.slice.call(pagesHost.querySelectorAll(selector));
        nodeIdx=Math.max(0,nodeList.indexOf(pg));
      }else{
        nodeList=[pg];nodeIdx=0;
      }
      renderNode(nodeList[nodeIdx]);
    }else{
      content.className=('czoom-content '+src.className).replace('sw-lb-zoomable','').replace(/\s+/g,' ');
      content.innerHTML=src.innerHTML;
      var inks=content.querySelectorAll('.cecp-ink-layer');
      for(var ii=0;ii<inks.length;ii++)inks[ii].parentNode.removeChild(inks[ii]);
    }
    overlay.classList.add('open');document.documentElement.style.overflow='hidden';
    updateNav();fitAndCenter();
  }
  function openImage(list,idx){                          // 图片模式(宿主调用)
    if(Date.now()-lastClose<450)return;                  // 刚点掉那次的 ghost click 别又把它打开(移动端穿透)
    ensure();
    if(overlay.parentNode!==document.body)document.body.appendChild(overlay);
    imgList=(list||[]).filter(Boolean);if(!imgList.length)return;
    mode='image';imgIdx=Math.max(0,Math.min(imgList.length-1,idx||0));
    overlay.classList.add('open');document.documentElement.style.overflow='hidden';
    showImg();
  }
  function showImg(){
    content.className='czoom-content czoom-img';
    content.innerHTML='<img alt="原图">';
    var img=content.querySelector('img');
    img.onload=fitAndCenter;
    img.src=imgList[imgIdx];
    if(img.complete&&img.naturalWidth)fitAndCenter();
    updateNav();
  }
  function nav(d){
    if(mode==='image'){if(imgList.length<2)return;imgIdx=(imgIdx+d+imgList.length)%imgList.length;showImg();return;}
    if(mode==='node'&&nodeList.length>1){nodeIdx=(nodeIdx+d+nodeList.length)%nodeList.length;renderNode(nodeList[nodeIdx]);updateNav();fitAndCenter();}
  }
  function close(){if(overlay){overlay.classList.remove('open');document.documentElement.style.overflow='';pts={};pinch=pan=down=null;lastClose=Date.now();}}
  function d2(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function mid(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
  function zoomAt(ns,cx,cy){ns=Math.max(minS,Math.min(maxS,ns));var k=ns/s;tx=cx-(cx-tx)*k;ty=cy-(cy-ty)*k;s=ns;clampPan();apply();}
  function bind(){
    overlay.addEventListener('pointerdown',function(e){
      if(overlay.setPointerCapture)try{overlay.setPointerCapture(e.pointerId);}catch(_){}
      pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var ids=Object.keys(pts);
      if(ids.length===1){pan={x:e.clientX,y:e.clientY,tx:tx,ty:ty};down={x:e.clientX,y:e.clientY,target:e.target};dragged=false;}
      else if(ids.length===2){var p=ids.map(function(i){return pts[i];});pinch={d:d2(p[0],p[1]),s:s};}
    });
    overlay.addEventListener('pointermove',function(e){
      if(!pts[e.pointerId])return;
      pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var ids=Object.keys(pts);
      if(ids.length>=2&&pinch){e.preventDefault();var p=ids.map(function(i){return pts[i];});var m=mid(p[0],p[1]);zoomAt(pinch.s*(d2(p[0],p[1])/pinch.d),m.x,m.y);}
      else if(ids.length===1&&pan){var dx=e.clientX-pan.x,dy=e.clientY-pan.y;if(dragged||Math.abs(dx)>6||Math.abs(dy)>6){dragged=true;e.preventDefault();tx=pan.tx+dx;ty=pan.ty+dy;clampPan();apply();}}
    });
    function up(e){
      var single=Object.keys(pts).length===1;
      delete pts[e.pointerId];
      if(Object.keys(pts).length<2)pinch=null;
      if(Object.keys(pts).length===0){
        pan=null;
        if(single&&down&&!dragged){                     // 一次干净的点击
          var t=down.target;
          if(t&&t.closest&&(t.closest('.p-chord:not(.empty)')||t.closest('.czoom-nav'))){down=null;return;} // 和弦/翻页钮: 不退出
          close();                                       // 点空白/音符/歌词/图片 -> 退出
        }
        down=null;
      }
    }
    overlay.addEventListener('pointerup',up);
    overlay.addEventListener('pointercancel',up);
    overlay.addEventListener('dblclick',function(e){
      if(e.target.closest('.p-chord:not(.empty)')||e.target.closest('.czoom-nav'))return;e.preventDefault();
      var fit=(mode==='image')?minS:Math.max(minS,Math.min(2.4,(window.innerWidth-8)/natW));
      if(s>fit*1.05){s=fit;tx=0;ty=(mode==='image'?0:12);clampPan();apply();}else zoomAt(fit*2.2,e.clientX,e.clientY);
    });
  }
  document.addEventListener('click',function(e){       // 未放大时点谱 -> 打开(图片由宿主 openImage 触发)
    if(isOpen())return;
    if(Date.now()-lastClose<450)return;                 // 刚点掉那次的 ghost click 穿透到下层谱, 别又打开
    var t=e.target;if(!t||!t.closest)return;
    if(t.closest('.p-chord:not(.empty)'))return;
    /* CECP-SCORE-INK: 正在用笔/荧光笔/橡皮时，点谱是「画」不是「放大」。
       两道判断都要：① target 就是画布(真实点击时画布在最上层，命中的就是它)；
       ② 谱里存在一个正在吃事件的画布(pointer-events!=='none')——
       合成事件或从子节点冒上来的 click 到不了画布，只靠 ① 会漏。 */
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
  document.addEventListener('keydown',function(e){if(!isOpen())return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')nav(-1);else if(e.key==='ArrowRight')nav(1);});
  window.addEventListener('resize',function(){if(isOpen()){clampPan();apply();}});
  window.CecpZoom={openImage:openImage};               // 宿主原图 lightbox 改调这个, 体验统一
})();
/* ═══════════ CECP-SCORE-ZOOM v1 END ═══════════ */
  /* 合法和弦 token 判定（同 CECP-CHORD-STYLE chordStylePitchClass 的思路）：
     根音 A-G 须在 token 开头（允许前置括号），可跟 #/b，
     其后若为小写字母则首字母限 m/s/a/d ——
     排除写在 chord 字段里的 "Fine"/"To Chorus" 等段落标记。 */
  function isChordLikeToken(token){
    const s=String(token||'').trim();
    let i=0;
    while(i<s.length&&s.charAt(i)==='(')i++;
    const ch=s.charAt(i);
    if(ch<'A'||ch>'G')return false;
    let j=i+1;
    const nx=s.charAt(j);
    if(nx==='#'||nx==='b')j++;
    const after=s.charAt(j);
    if(after>='a'&&after<='z'&&'msad'.indexOf(after)<0)return false;
    return true;
  }
  function trChordToken(ch,st,useFlat){
    const raw=String(ch||'');
    if(!isChordLikeToken(raw))return raw;
    const m=raw.match(/^([A-G](?:#|b)?)([^A-G]*)(.*)$/);
    if(m && m[1] && !m[3]){
      let rest=m[2]||'';
      rest=rest.replace(/\/\s*([A-G](?:#|b)?)/g,(a,b)=>'/'+trBass(b,st,useFlat));
      return trKeyName(m[1],st,useFlat)+rest;
    }
    return raw.replace(/(^|[^A-Za-z#b])([A-G](?:#|b)?)(maj|min|dim|aug|sus|add|m(?!aj)|[0-9+\-#b°øº⁰¹²³⁴⁵⁶⁷⁸⁹]*)(\/\s*([A-G](?:#|b)?))?(?=$|[^A-Za-z#b])/g,function(_,lead,root,suf,bassPart,bassRoot){
      let out=trKeyName(root,st,useFlat)+(suf||'');
      if(bassPart)out+='/'+trBass(bassRoot,st,useFlat);
      return lead+out;
    });
  }
  function resizeChordGap(gap,len){
    const chars=[...String(gap||'')].map(ch=>ch==='\u3164'?'\u3000':ch);
    if(!chars.length||len<=0)return '';
    let out='';
    for(let i=0;i<len;i++)out+=chars[i%chars.length];
    return out;
  }
  function trChord(ch,st,useFlat){
    // At the original pitch preserve the author's spelling, including slash basses.
    if(!ch||st%12===0)return ch;
    const parts=String(ch).split(/([ \t\u3164]+)/);
    let out='';
    for(let i=0;i<parts.length;i++){
      const part=parts[i];
      if(!/[^\s\u3164]/.test(part)){out+=part;continue;}
      const tr=trChordToken(part,st,useFlat);
      out+=tr;
      if(i+1<parts.length&&/[ \t\u3164]+/.test(parts[i+1])){
        const gap=parts[i+1];
        let nextLen=Math.max(0,[...gap].length + ([...part].length - [...tr].length));
        if(nextLen===0 && i+2<parts.length && /[^\s\u3164]/.test(parts[i+2]))nextLen=1;
        out+=resizeChordGap(gap,nextLen);
        i++;
      }
    }
    return out;
  }
  function calcCapo(target,orig){
    const {root:targetRoot,suf:targetSuf}=parseKeyName(target);
    const {root:origRoot}=parseKeyName(orig);
    const t=NOTE_MAP[targetRoot], o=NOTE_MAP[origRoot];
    if(t===undefined||o===undefined)return {st:0,capo:0,playKey:target};
    const st=(t-o+12)%12;
    let best=null;
    ['C','D','E','F','G','A','B'].forEach(function(pk){
      const c=(t-NOTE_MAP[pk]+12)%12;
      if(c<=7 && (!best || c<best.capo)) best={playKey:pk+targetSuf,capo:c};
    });
    return {st, capo:best?best.capo:0, playKey:best?best.playKey:target};
  }
  function stepKeyName(key,delta){
    const parsed=parseKeyName(key);
    const n=NOTE_MAP[parsed.root];
    if(n===undefined)return key;
    const roots=KEY_SET_AUTO;
    return roots[(n+delta+120)%12]+parsed.suf;
  }
  let _mpAudio=null,_mpSongs=[],_mpIdx=-1,_mpLoop=false,_mpShuffle=false,_mpLrc=[],_mpLrcIdx=-1,_mpLrcTimed=false,_mpCurrentSong=null,_mpCoverFallback='',_mpExpanded=false,_mpSideMode='song',_mpSideCollapsed=false,_mpLyricsOpen=true,_mpPlayRequestId=0,_mpReturnUrl='';
  const MP_PLAYBACK_KEY='cecp:musiclib:playback:v1';
  const AUTO_QUEUE_EXCLUDED_ARTISTS=new Set(['诗歌本']);
  function _mpIsExcludedFromAutoQueue(song){
    if(!song)return false;
    const artist=String(song.artist||song.displayArtist||'').trim();
    return AUTO_QUEUE_EXCLUDED_ARTISTS.has(artist);
  }
  function _mpIsAutoQueueEligible(song){
    return hasSongAudio(song)&&!_mpIsExcludedFromAutoQueue(song);
  }
  const _mpShufflePlayed=new Set();
  let _mpQueueOrigin='auto',_mpPlaybackReady=false,_mpRestoring=false,_mpLastSavedAt=0;
  function _mpSavePlayback(force=false){
    if(!_mpPlaybackReady||_mpRestoring||(!force&&Date.now()-_mpLastSavedAt<3000))return;
    _mpLastSavedAt=Date.now();
    try{
      if(!_mpSongs.length){localStorage.removeItem(MP_PLAYBACK_KEY);return;}
      localStorage.setItem(MP_PLAYBACK_KEY,JSON.stringify({
        version:1,queueIds:_mpSongs.map(song=>song.id),currentId:_mpCurrentSong?.id||_mpSongs[_mpIdx]?.id,
        time:Number(_mpAudio?.currentTime)||0,origin:_mpQueueOrigin,repeat:_mpLoop,shuffle:_mpShuffle,shufflePlayedIds:[..._mpShufflePlayed],
        volume:_mpAudio?.volume??1,updatedAt:Date.now()
      }));
    }catch(_){}
  }
  function _mpRestorePlayback(){
    if(_mpPlaybackReady)return;
    let saved;try{saved=JSON.parse(localStorage.getItem(MP_PLAYBACK_KEY)||'null');}catch(_){}
    _mpPlaybackReady=true;
    if(!saved||saved.version!==1||!Array.isArray(saved.queueIds))return;
    const byId=new Map(songs.filter(hasSongAudio).map(song=>[song.id,song]));
    _mpSongs=[...new Set(saved.queueIds.slice(0,2000))].map(id=>byId.get(id)).filter(Boolean);
    if(!_mpSongs.length){_mpSavePlayback(true);return;}
    _mpQueueOrigin=saved.origin==='manual'?'manual':'auto';
    if(_mpQueueOrigin!=='manual'){
      _mpSongs=_mpSongs.filter(song=>_mpIsAutoQueueEligible(song)||song.id===saved.currentId);
      if(!_mpSongs.length){_mpSavePlayback(true);return;}
    }
    _mpLoop=saved.repeat===true;_mpShuffle=saved.shuffle===true;
    if(_mpShuffle)_mpEnsureShuffleQueue();
    if(_mpShuffle&&Array.isArray(saved.shufflePlayedIds))saved.shufflePlayedIds.filter(id=>byId.has(id)).forEach(id=>_mpShufflePlayed.add(id));
    _mpIdx=Math.max(0,_mpSongs.findIndex(song=>song.id===saved.currentId));
    const song=_mpSongs[_mpIdx];
    _mpRestoring=true;_mpBind();
    _mpAudio.volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):1;
    const position=song.id===saved.currentId&&Number.isFinite(saved.time)?Math.max(0,saved.time):0;
    const restorePosition=()=>{
      _mpAudio.removeEventListener('loadedmetadata',restorePosition);
      _mpAudio.removeEventListener('error',restoreFailed);
      if(_mpCurrentSong?.id===song.id){
        try{_mpAudio.currentTime=Math.min(position,Math.max(0,(_mpAudio.duration||position)-.25));}catch(_){}
      }
      _mpRestoring=false;_mpSavePlayback(true);
    };
    const restoreFailed=()=>{_mpRestoring=false;_mpAudio.removeEventListener('loadedmetadata',restorePosition);};
    _mpAudio.addEventListener('loadedmetadata',restorePosition,{once:true});
    _mpAudio.addEventListener('error',restoreFailed,{once:true});
    _mpLoadAndPlaySong(song,false);
    _mpSyncModeUI();
    const volume=$('ml-player-dock-vol');if(volume)volume.value=String(_mpAudio.volume);
  }
  window.addEventListener('pagehide',()=>_mpSavePlayback(true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)_mpSavePlayback(true);});

  let _mpAudioCtx=null,_mpPitchGraph=null,_mpPitchGraphPromise=null,_mpPitchGraphFailed=false,_mpPitchSemi=0,_mpFinePitch=0,_mpSpeed=1,_mpPitchMode='off',_mpPitchStore=null,_mpPitchWarned=false;
  let _mpAbLoop=false,_mpLoopA=0,_mpLoopB=30,_mpPanelOpen=false,_mpDetectingKeySongId='';
  let _mpLastUserSpeedAt=0,_mpLastUserSpeedVal=1,_mpLastRateWarnAt=0;
  const MP_PITCH_KEY='cecp:musiclib:audio-pitch:v1';
  const MP_PITCH_MIN=-12;
  const MP_PITCH_MAX=12;

  function _mpFmt(t){
    if(!isFinite(t)) return '0:00';
    const m=Math.floor(t/60), s=Math.floor(t%60);
    return m+':'+String(s).padStart(2,'0');
  }
  function _mpClampPitch(v){
    return Math.max(MP_PITCH_MIN,Math.min(MP_PITCH_MAX,parseInt(v,10)||0));
  }
  function _mpClampFinePitch(v){
    return Math.max(-100,Math.min(100,parseInt(v,10)||0));
  }
  function _mpClampSpeed(v){
    return Math.max(0.25,Math.min(4,parseFloat(v)||1));
  }
  function _mpTotalPitch(){
    return _mpClampPitch(_mpPitchSemi)+(_mpClampFinePitch(_mpFinePitch)/100);
  }
  function _mpPitchText(v){
    v=_mpClampPitch(v);
    return v>0?'+'+v:String(v);
  }
  function _mpFinePitchText(v){
    v=_mpClampFinePitch(v);
    return v>0?'+'+v:String(v);
  }
  function _mpSpeedText(v){
    return Math.round(_mpClampSpeed(v)*100)+'%';
  }
  function _mpNormalizeKeyName(raw){
    const s=String(raw||'').trim();
    if(!s) return '';
    const m=s.match(/^([A-Ga-g])([#b]?)(?:(maj)|(min|m))?$/i);
    if(!m) return '';
    const letter=m[1].toUpperCase();
    const acc=m[2]==='#'?'#':((m[2]==='b'||m[2]==='B')?'b':'');
    const root=letter+acc;
    if(NOTE_MAP[root]===undefined) return '';
    return root+(m[4]?'m':'');
  }
  function _mpKeyMajorRootIdx(key){
    const norm=_mpNormalizeKeyName(key);
    if(!norm) return -1;
    const {root,suf}=parseKeyName(norm);
    const idx=NOTE_MAP[root];
    if(idx===undefined) return -1;
    return /^m(?!aj)/i.test(suf)?(idx+3)%12:idx;
  }
  function _mpCalcAudioSyncSemitones(audioBaseKey,detailKey){
    const o=_mpKeyMajorRootIdx(audioBaseKey);
    const t=_mpKeyMajorRootIdx(detailKey);
    if(o<0||t<0) return null;
    return ((t-o+18)%12)-6;
  }
  function _mpLoadPitchStore(){
    if(_mpPitchStore) return _mpPitchStore;
    try{
      _mpPitchStore=JSON.parse(localStorage.getItem(MP_PITCH_KEY)||'{}')||{};
    }catch(_){
      _mpPitchStore={};
    }
    return _mpPitchStore;
  }
  function _mpGetSongAudioKey(song){
    const id=song&&song.id;
    const raw=id?_mpLoadPitchStore()[id]:null;
    if(raw&&typeof raw==='object'){
      const stored=_mpNormalizeKeyName(raw.audioKey);
      if(stored) return {key:stored,source:raw.audioKeySource||'manual'};
    }
    const meta=_mpNormalizeKeyName(song&&(song.audioKey||song.mp3Key));
    if(meta) return {key:meta,source:'song'};
    return {key:'',source:''};
  }
  function _mpSaveSongPitch(songId,value){
    if(!songId) return;
    const store=_mpLoadPitchStore();
    const prev=store[songId];
    const prevKey=(prev&&typeof prev==='object')?_mpNormalizeKeyName(prev.audioKey):'';
    const prevSource=(prevKey&&prev&&typeof prev==='object'&&prev.audioKeySource)?String(prev.audioKeySource):'';
    const next={
      transpose:_mpClampPitch(value),
      pitch:_mpClampFinePitch(_mpFinePitch),
      speed:Math.round(_mpClampSpeed(_mpSpeed)*100)
    };
    if(prevKey){
      next.audioKey=prevKey;
      if(prevSource) next.audioKeySource=prevSource;
    }
    if(next.transpose||next.pitch||next.speed!==100||next.audioKey) store[songId]=next;
    else delete store[songId];
    try{ localStorage.setItem(MP_PITCH_KEY,JSON.stringify(store)); }catch(_){}
  }
  function _mpSyncPlayerKeyBadge(song){
    const xk=$('ml-player-key');
    if(!xk) return;
    const s=song||{};
    const origKey=s.origKey?String(s.origKey).trim():'';
    const audioBaseKey=_mpGetSongAudioKey(s).key;
    if(audioBaseKey){
      if(origKey&&_mpKeyMajorRootIdx(audioBaseKey)!==_mpKeyMajorRootIdx(origKey)){
        xk.textContent='谱 '+origKey+' · 音 '+audioBaseKey;
      }else{
        xk.textContent='调: '+audioBaseKey;
      }
    }else{
      xk.textContent='谱调: '+(origKey||'—');
    }
  }
  function _mpSetSongAudioKey(songId,key,source='manual'){
    if(!songId) return;
    const norm=_mpNormalizeKeyName(key);
    const store=_mpLoadPitchStore();
    const prev=store[songId];
    const next={
      transpose:_mpClampPitch(typeof prev==='number'?prev:(prev&&prev.transpose)),
      pitch:_mpClampFinePitch(prev&&typeof prev==='object'?prev.pitch:0),
      speed:Math.round(_mpClampSpeed(((prev&&typeof prev==='object'?prev.speed:100)||100)/100)*100)
    };
    if(norm){
      next.audioKey=norm;
      next.audioKeySource=source||'manual';
    }
    if(next.transpose||next.pitch||next.speed!==100||next.audioKey) store[songId]=next;
    else delete store[songId];
    try{ localStorage.setItem(MP_PITCH_KEY,JSON.stringify(store)); }catch(_){}
    _mpSetPitchUi(_mpPitchSemi,_mpPitchMode);
    _mpSyncPlayerKeyBadge(_mpSongs[_mpIdx]||_mpCurrentSong);
  }
  function _mpSongPitchSettings(song){
    const id=song&&song.id;
    const raw=id?_mpLoadPitchStore()[id]:null;
    if(typeof raw==='number') return {transpose:_mpClampPitch(raw),pitch:0,speed:100};
    if(raw&&typeof raw==='object'){
      return {
        transpose:_mpClampPitch(raw.transpose),
        pitch:_mpClampFinePitch(raw.pitch),
        speed:Math.round(_mpClampSpeed((raw.speed||100)/100)*100)
      };
    }
    return {transpose:0,pitch:0,speed:100};
  }
  function _mpSetPitchUi(value,mode){
    const trans=_mpClampPitch(value);
    const fine=_mpClampFinePitch(_mpFinePitch);
    const speed=_mpClampSpeed(_mpSpeed);
    const active=trans!==0||fine!==0||Math.round(speed*100)!==100;
    const displayMode=(mode==='off'&&Math.round(speed*100)!==100)?'rate':mode;
    document.querySelectorAll('.ml-audio-tool').forEach(el=>{
      el.classList.toggle('is-shifted',active);
      el.classList.toggle('is-native',mode==='limited');
      el.classList.toggle('is-pro',mode==='pro');
      el.classList.toggle('is-rate',false);
      el.classList.toggle('is-loading',mode==='loading');
      el.classList.toggle('is-limited',mode==='limited');
      el.dataset.pitchMode=displayMode||'off';
      el.title=mode==='pro'?'SoundTouch 独立变调':(mode==='loading'?'正在启动音频处理':'音频变调与变速');
      const v=el.querySelector('.ml-audio-tool-v');
      const tag=el.querySelector('.ml-audio-tool-mode');
      // 紧凑标签：只显示真正被改过的那几项，详细数值在面板里看（原来那串太长，控件行放不下）
      if(v){
        const bits=[];
        if(trans!==0) bits.push(_mpPitchText(trans));
        if(fine!==0) bits.push('♪'+_mpFinePitchText(fine));
        if(Math.round(speed*100)!==100) bits.push(_mpSpeedText(speed));
        v.textContent=bits.length?bits.join(' '):'变调';
      }
      if(tag) tag.textContent=mode==='pro'?'PRO':(mode==='loading'?'…':(mode==='limited'?'ERR':'OFF'));
    });
    const set=(id,val)=>{ const el=$(id); if(el) el.textContent=val; };
    const setVal=(id,val)=>{ const el=$(id); if(el) el.value=String(val); };
    const song=_mpSongs[_mpIdx]||_mpCurrentSong||{};
    const origNorm=_mpNormalizeKeyName(song.origKey);
    const audioKeyInfo=(typeof _mpGetSongAudioKey==='function')?_mpGetSongAudioKey(song):{key:'',source:''};
    const audioBaseKey=audioKeyInfo.key||'';
    const targetAudioKey=audioBaseKey?trKeyName(audioBaseKey,trans):'';
    const transLabel=targetAudioKey?(trans===0?`0 · ${audioBaseKey}`:`${_mpPitchText(trans)} · ${targetAudioKey}`):_mpPitchText(trans);
    set('ml-audio-transpose-value',transLabel);
    set('ml-audio-pitch-value',_mpFinePitchText(fine));
    set('ml-audio-speed-value',_mpSpeedText(speed));
    setVal('ml-audio-transpose-range',trans);
    setVal('ml-audio-pitch-range',fine);
    setVal('ml-audio-speed-range',Math.max(50,Math.min(150,Math.round(speed*100))));
    const baseSel=$('ml-audio-base-key');
    if(baseSel){
      baseSel.querySelectorAll('option[data-custom="1"]').forEach(opt=>opt.remove());
      const origParts=origNorm?parseKeyName(origNorm):null;
      const origRootIdx=origParts?NOTE_MAP[origParts.root]:undefined;
      const origIsMinor=origParts?/^m(?!aj)/i.test(origParts.suf):false;
      const audioParts=audioBaseKey?parseKeyName(audioBaseKey):null;
      const audioRootIdx=audioParts?NOTE_MAP[audioParts.root]:undefined;
      const audioIsMinor=audioParts?/^m(?!aj)/i.test(audioParts.suf):false;
      let matchedVal='';
      let enharmonicVal='';
      baseSel.querySelectorAll('option').forEach(opt=>{
        opt.textContent=opt.value||'未标注';
        if(!opt.value) return;
        const p=parseKeyName(opt.value);
        const r=NOTE_MAP[p.root];
        const minor=/^m(?!aj)/i.test(p.suf);
        if(origRootIdx!==undefined&&r===origRootIdx&&minor===origIsMinor){
          opt.textContent=opt.value+' (同谱)';
        }
        if(audioBaseKey){
          if(opt.value===audioBaseKey) matchedVal=opt.value;
          else if(!enharmonicVal&&audioRootIdx!==undefined&&r===audioRootIdx&&minor===audioIsMinor) enharmonicVal=opt.value;
        }
      });
      if(audioBaseKey&&!matchedVal){
        if(enharmonicVal){
          matchedVal=enharmonicVal;
        }else{
          const custom=document.createElement('option');
          custom.dataset.custom='1';
          custom.value=audioBaseKey;
          custom.textContent=audioBaseKey;
          baseSel.appendChild(custom);
          matchedVal=audioBaseKey;
        }
      }
      baseSel.value=matchedVal;
      baseSel.classList.toggle('has-key',!!audioBaseKey);
      baseSel.disabled=!song.id;
      const src=audioKeyInfo.source;
      baseSel.title=src==='song'?'来自歌曲数据':(src==='detected'?'已自动测调，可手动微调':(src==='manual'?'已手动标注':'未标注时仅按相对半音变调'));
    }
    const detectBtn=$('ml-audio-detect-key');
    if(detectBtn){
      const detecting=!!(_mpDetectingKeySongId&&song.id&&_mpDetectingKeySongId===song.id);
      detectBtn.disabled=!song.id||!_mpAudio?.src||detecting;
      detectBtn.textContent=detecting?'测调中…':'测调';
      detectBtn.classList.toggle('is-loading',detecting);
    }
    const syncBtn=$('ml-audio-transpose-sync');
    if(syncBtn){
      const syncSemi=(audioBaseKey&&_activeDetailKey&&typeof _mpCalcAudioSyncSemitones==='function')?_mpCalcAudioSyncSemitones(audioBaseKey,_activeDetailKey):null;
      const canSync=!!(_activeDetailSongId&&song.id===_activeDetailSongId&&_activeDetailKey&&audioBaseKey&&syncSemi!==null&&syncSemi!==trans);
      syncBtn.hidden=!canSync;
      if(canSync){
        syncBtn.textContent='同步 '+_activeDetailKey+'调';
        syncBtn.title=`按音频原调 ${audioBaseKey} 同步至当前歌谱调性（${_activeDetailKey}，${_mpPitchText(syncSemi)} 半音）`;
      }
    }
    const bpm=parseInt(song.bpm,10);
    set('ml-audio-tempo-value',bpm?`${Math.round(bpm*speed)} bpm`:'— bpm');
    const transRow=document.querySelector('#ml-audio-panel .ml-audio-panel-row[data-control="transpose"]');
    const speedRow=document.querySelector('#ml-audio-panel .ml-audio-panel-row[data-control="speed"]');
    const pitchRow=document.querySelector('#ml-audio-panel .ml-audio-panel-row[data-control="pitch"]');
    const loopRow=document.querySelector('#ml-audio-panel .ml-audio-panel-row[data-control="loop"]');
    if(transRow) transRow.classList.toggle('is-active',trans!==0);
    if(pitchRow) pitchRow.classList.toggle('is-active',fine!==0);
    if(speedRow) speedRow.classList.toggle('is-active',Math.round(speed*100)!==100);
    if(loopRow) loopRow.classList.toggle('is-active',!!_mpAbLoop);
    document.querySelectorAll('.ml-audio-speed-presets button').forEach(btn=>{
      const preset=_mpClampSpeed(btn.dataset.speed);
      btn.classList.toggle('active',Math.round(preset*100)===Math.round(speed*100));
    });
    _mpSyncPanelPlaybackUi();
  }
  function _mpSetParam(param,value){
    if(!param) return;
    try{
      const now=_mpAudioCtx?_mpAudioCtx.currentTime:0;
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value,now,0.012);
    }catch(_){
      try{ param.value=value; }catch(__){}
    }
  }
  async function _mpCanReadCurrentAudio(){
    if(!_mpAudio) return false;
    const src=_mpAudio.currentSrc||_mpAudio.src||'';
    if(!src) return false;
    try{
      const url=new URL(src,location.href);
      if(url.origin===location.origin) return true;
      if(_mpAudio.crossOrigin!=='anonymous') return false;
      const response=await fetch(url.href,{method:'HEAD',mode:'cors',cache:'no-store',credentials:'omit'});
      return response.ok;
    }catch(err){
      try{ console.warn('[musiclib] CORS audio check failed',err); }catch(_){}
      return false;
    }
  }
  function _mpFftRadix2(re,im){
    const n=re.length;
    for(let i=1,j=0;i<n;i++){
      let bit=n>>1;
      for(;j&bit;bit>>=1) j^=bit;
      j^=bit;
      if(i<j){
        const tr=re[i];re[i]=re[j];re[j]=tr;
        const ti=im[i];im[i]=im[j];im[j]=ti;
      }
    }
    for(let len=2;len<=n;len<<=1){
      const ang=(-2*Math.PI)/len;
      const wlenRe=Math.cos(ang),wlenIm=Math.sin(ang);
      const half=len>>1;
      for(let i=0;i<n;i+=len){
        let wRe=1,wIm=0;
        for(let j=0;j<half;j++){
          const uRe=re[i+j],uIm=im[i+j];
          const vRe=re[i+j+half]*wRe-im[i+j+half]*wIm;
          const vIm=re[i+j+half]*wIm+im[i+j+half]*wRe;
          re[i+j]=uRe+vRe;im[i+j]=uIm+vIm;
          re[i+j+half]=uRe-vRe;im[i+j+half]=uIm-vIm;
          const nextRe=wRe*wlenRe-wIm*wlenIm;
          wIm=wRe*wlenIm+wIm*wlenRe;
          wRe=nextRe;
        }
      }
    }
  }
  function _mpAnalyzeKeyFromSamples(samples,sampleRate,hintOrigKey){
    if(!samples||!samples.length||!(sampleRate>0)) return null;
    const total=samples.length;
    const dur=total/sampleRate;
    const startSec=dur>25?Math.min(15,dur*0.12):0;
    const endSec=Math.min(dur,startSec+60);
    const startIdx=Math.max(0,Math.floor(startSec*sampleRate));
    const endIdx=Math.min(total,Math.floor(endSec*sampleRate));
    const dec=Math.max(1,Math.floor(sampleRate/11025));
    const effRate=sampleRate/dec;
    const dsLen=Math.floor((endIdx-startIdx)/dec);
    const N=4096;
    if(dsLen<N) return null;
    const ds=new Float32Array(dsLen);
    for(let i=0;i<dsLen;i++){
      let sum=0;
      const base=startIdx+i*dec;
      for(let j=0;j<dec;j++) sum+=samples[base+j];
      ds[i]=sum/dec;
    }
    const hann=new Float32Array(N);
    for(let i=0;i<N;i++) hann[i]=0.5*(1-Math.cos((2*Math.PI*i)/(N-1)));
    const re=new Float32Array(N);
    const im=new Float32Array(N);
    const maxStart=dsLen-N;
    const numFrames=Math.min(72,Math.max(1,Math.floor(dsLen/(N/2))));
    const step=numFrames>1?maxStart/(numFrames-1):0;
    const chroma=new Float64Array(12);
    const minBin=Math.max(1,Math.ceil((65*N)/effRate));
    const maxBin=Math.min((N>>1)-1,Math.floor((2093*N)/effRate));
    const mags=new Float32Array(maxBin+1);
    let activeFrames=0;
    for(let f=0;f<numFrames;f++){
      const offset=Math.min(maxStart,Math.floor(f*step));
      let energy=0;
      for(let i=0;i<N;i++){
        const v=ds[offset+i];
        energy+=v*v;
        re[i]=v*hann[i];
        im[i]=0;
      }
      if(Math.sqrt(energy/N)<0.008) continue;
      activeFrames++;
      _mpFftRadix2(re,im);
      let peak=0;
      for(let k=minBin;k<=maxBin;k++){
        const mag=Math.hypot(re[k],im[k]);
        mags[k]=mag;
        if(mag>peak) peak=mag;
      }
      if(!(peak>0)) continue;
      for(let k=minBin;k<=maxBin;k++){
        const rel=mags[k]/peak;
        if(rel<0.05) continue;
        const freq=(k*effRate)/N;
        const midi=69+12*Math.log2(freq/440);
        const nearest=Math.round(midi);
        const dist=Math.abs(midi-nearest);
        const w=Math.exp(-12*dist*dist)*(freq<=500?1.3:1.0);
        const pc=((nearest%12)+12)%12;
        chroma[pc]+=rel*w;
      }
    }
    if(activeFrames<2) return null;
    let totalChroma=0;
    for(let i=0;i<12;i++) totalChroma+=chroma[i];
    if(!(totalChroma>0)) return null;
    const KK_MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
    const KK_MIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
    const MAJOR_NAMES=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
    const MINOR_NAMES=['Cm','C#m','Dm','Ebm','Em','Fm','F#m','Gm','G#m','Am','Bbm','Bm'];
    let cMean=0;
    for(let i=0;i<12;i++) cMean+=chroma[i]/12;
    let cDen=0;
    for(let i=0;i<12;i++){ const d=chroma[i]-cMean; cDen+=d*d; }
    if(!(cDen>0)) return null;
    const corr=(profile,root)=>{
      let pMean=0;
      for(let i=0;i<12;i++) pMean+=profile[i]/12;
      let num=0,pDen=0;
      for(let i=0;i<12;i++){
        const dc=chroma[i]-cMean;
        const dp=profile[(i-root+12)%12]-pMean;
        num+=dc*dp;
        pDen+=dp*dp;
      }
      return pDen>0?num/Math.sqrt(cDen*pDen):0;
    };
    const candidates=[];
    for(let r=0;r<12;r++){
      candidates.push({root:r,minor:false,majorRoot:r,name:MAJOR_NAMES[r],score:corr(KK_MAJ,r)});
      candidates.push({root:r,minor:true,majorRoot:(r+3)%12,name:MINOR_NAMES[r],score:corr(KK_MIN,r)});
    }
    candidates.sort((a,b)=>b.score-a.score);
    const hintNorm=_mpNormalizeKeyName(hintOrigKey);
    const hintParts=hintNorm?parseKeyName(hintNorm):null;
    const hintRootIdx=hintParts?NOTE_MAP[hintParts.root]:undefined;
    const hintMinor=hintParts?/^m(?!aj)/i.test(hintParts.suf):false;
    if(candidates.length>=2&&candidates[0].majorRoot===candidates[1].majorRoot&&candidates[0].score-candidates[1].score<0.08){
      if(hintNorm){
        if(candidates[1].minor===hintMinor&&candidates[0].minor!==hintMinor){
          const tmp=candidates[0];candidates[0]=candidates[1];candidates[1]=tmp;
        }
      }else if(candidates[0].score-candidates[1].score<0.04&&!candidates[1].minor&&candidates[0].minor){
        const tmp=candidates[0];candidates[0]=candidates[1];candidates[1]=tmp;
      }
    }
    let key=candidates[0].name;
    if(hintNorm&&hintRootIdx===candidates[0].root&&hintMinor===candidates[0].minor){
      key=hintNorm;
    }
    const altKey=candidates[1]?candidates[1].name:'';
    const scoreGap=candidates[1]?(candidates[0].score-candidates[1].score):1;
    return {
      key,
      altKey,
      score:candidates[0].score,
      scoreGap,
      confidence:Math.max(0,Math.min(1,candidates[0].score))
    };
  }
  async function _mpDetectCurrentSongKey(){
    if(_mpDetectingKeySongId) return null;
    const song=_mpSongs[_mpIdx]||_mpCurrentSong;
    const src=_mpAudio?.currentSrc||_mpAudio?.src||'';
    if(!song?.id||!src){
      showToast('请先打开一首可播放的音频');
      return null;
    }
    const readable=await _mpCanReadCurrentAudio();
    if(!readable){
      showToast('当前音频受跨域限制，请手动选择音频原调');
      return null;
    }
    const targetSongId=song.id;
    _mpDetectingKeySongId=targetSongId;
    _mpSetPitchUi(_mpPitchSemi,_mpPitchMode);
    let ctx=null;
    try{
      const srcUrl=new URL(src,location.href);
      const isSameOrigin=srcUrl.origin===location.origin;
      const resp=await fetch(srcUrl.href,{
        mode:isSameOrigin?'same-origin':'cors',
        credentials:isSameOrigin?'same-origin':'omit'
      });
      if(!resp.ok) throw new Error('HTTP '+resp.status);
      const arrayBuf=await resp.arrayBuffer();
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC){
        showToast('当前浏览器不支持音频分析，请手动选择音频原调');
        return null;
      }
      ctx=new AC();
      const audioBuf=await ctx.decodeAudioData(arrayBuf.slice(0));
      const chCount=audioBuf.numberOfChannels||1;
      const len=audioBuf.length||0;
      const mono=new Float32Array(len);
      for(let c=0;c<chCount;c++){
        const ch=audioBuf.getChannelData(c);
        for(let i=0;i<len;i++) mono[i]+=ch[i]/chCount;
      }
      const res=_mpAnalyzeKeyFromSamples(mono,audioBuf.sampleRate,song.origKey);
      if(!res||!res.key){
        showToast('未能识别稳定调性，请手动选择音频原调');
        return null;
      }
      _mpDetectingKeySongId='';
      _mpSetSongAudioKey(targetSongId,res.key,'detected');
      const altHint=(res.altKey&&res.scoreGap<0.08)?`（次选 ${res.altKey}，可手动微调）`:'';
      showToast(`已识别音频原调：${res.key}${altHint}`);
      return res;
    }catch(err){
      try{ console.warn('[musiclib] audio key detection failed',err); }catch(_){}
      showToast('音频测调失败，请手动选择音频原调');
      return null;
    }finally{
      if(ctx&&typeof ctx.close==='function'){
        try{ await ctx.close(); }catch(_){}
      }
      if(_mpDetectingKeySongId===targetSongId){
        _mpDetectingKeySongId='';
        _mpSetPitchUi(_mpPitchSemi,_mpPitchMode);
      }
    }
  }
  function _mpCreateSoundTouchNode(ctx){
    return new AudioWorkletNode(ctx,'soundtouch-processor',{
      numberOfInputs:1,
      numberOfOutputs:1,
      outputChannelCount:[2],
      processorOptions:{sampleBufferType:'circular',interpolationStrategy:'lanczos'}
    });
  }
  function _mpEnsurePitchGraph(){
    if(!_mpAudio) return Promise.resolve(false);
    if(_mpPitchGraph&&_mpPitchGraph.ready) return Promise.resolve(true);
    if(_mpPitchGraphPromise) return _mpPitchGraphPromise;
    if(_mpPitchGraphFailed) return Promise.resolve(false);
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC||!window.AudioWorkletNode) return Promise.resolve(false);

    _mpPitchGraphPromise=(async()=>{
      const readable=await _mpCanReadCurrentAudio();
      if(!readable) throw new Error('Audio CORS is not available');

      if(!_mpAudioCtx){
        _mpAudioCtx=new AC({latencyHint:'playback'});
        _mpBindAudioContextLifecycle(_mpAudioCtx);
      }
      await _mpAudioCtx.audioWorklet.addModule(SOUNDTOUCH_PROCESSOR_URL);

      const source=_mpAudioCtx.createMediaElementSource(_mpAudio);
      const dry=_mpAudioCtx.createGain();
      const wet=_mpAudioCtx.createGain();
      const limiter=_mpAudioCtx.createDynamicsCompressor();
      const node=_mpCreateSoundTouchNode(_mpAudioCtx);

      dry.gain.value=1;
      wet.gain.value=0;
      limiter.threshold.value=-3;
      limiter.knee.value=6;
      limiter.ratio.value=12;
      limiter.attack.value=0.004;
      limiter.release.value=0.12;

      source.connect(dry);
      dry.connect(_mpAudioCtx.destination);
      source.connect(node);
      node.connect(wet);
      wet.connect(limiter);
      limiter.connect(_mpAudioCtx.destination);

      _mpPitchGraph={source,dry,wet,node,limiter,ready:true,warmed:false,lastMetrics:null};
      node.port.onmessage=event=>{
        const data=event&&event.data;
        if(!data||data.type!=='metrics'||!_mpPitchGraph||_mpPitchGraph.node!==node) return;
        _mpPitchGraph.lastMetrics=data;
        const hasAudio=Number(data.outputPeak)>0.00005||Number(data.outputRms)>0.00002;
        if(!_mpPitchGraph.warmed&&hasAudio&&Number(data.blockCount)>=80){
          _mpPitchGraph.warmed=true;
          if(Math.abs(_mpTotalPitch())>0.0001) _mpPitchMode='pro';
          _mpApplyPitch();
        }
      };
      node.onprocessorerror=()=>{
        if(!_mpPitchGraph||_mpPitchGraph.node!==node) return;
        _mpPitchGraph.warmed=false;
        _mpPitchMode='limited';
        _mpApplyPitch();
        showToast('音频处理器发生错误，已自动恢复原声');
      };
      await _mpResumeAudioContext('pitch-graph');
      return true;
    })().catch(err=>{
      _mpPitchGraphFailed=true;
      if(!_mpPitchWarned){
        _mpPitchWarned=true;
        try{ console.error('[musiclib] SoundTouch pitch processor unavailable',err); }catch(_){}
      }
      return false;
    }).finally(()=>{
      _mpPitchGraphPromise=null;
    });
    return _mpPitchGraphPromise;
  }
  function _mpApplyPitch(){
    const semi=_mpClampPitch(_mpPitchSemi);
    const total=_mpTotalPitch();
    const speed=_mpClampSpeed(_mpSpeed);
    const shifted=Math.abs(total)>0.0001 && _mpPitchMode==='pro' && _mpPitchGraph&&_mpPitchGraph.ready&&_mpPitchGraph.warmed;

    _mpSetPitchUi(semi,_mpPitchMode);
    if(_mpAudio){
      try{ _mpAudio.playbackRate=speed; }catch(_){}
      try{ _mpAudio.preservesPitch=!shifted; }catch(_){}
      try{ _mpAudio.mozPreservesPitch=!shifted; }catch(_){}
      try{ _mpAudio.webkitPreservesPitch=!shifted; }catch(_){}
    }
    if(!_mpPitchGraph||!_mpPitchGraph.ready) return;

    _mpSetParam(_mpPitchGraph.node.parameters.get('pitch'),1);
    _mpSetParam(_mpPitchGraph.node.parameters.get('pitchSemitones'),total);
    _mpSetParam(_mpPitchGraph.node.parameters.get('playbackRate'),speed);

    const now=_mpAudioCtx.currentTime;
    const switchAt=now;
    try{
      _mpPitchGraph.dry.gain.cancelScheduledValues(now);
      _mpPitchGraph.wet.gain.cancelScheduledValues(now);
      _mpPitchGraph.dry.gain.setTargetAtTime(shifted?0:1,switchAt,0.055);
      _mpPitchGraph.wet.gain.setTargetAtTime(shifted?1:0,switchAt,0.055);
    }catch(_){
      _mpPitchGraph.dry.gain.value=shifted?0:1;
      _mpPitchGraph.wet.gain.value=shifted?1:0;
    }
  }
  function _mpSetPitch(value,save=true){
    _mpPitchSemi=_mpClampPitch(value);
    const total=_mpTotalPitch();
    if(save){
      const song=_mpSongs[_mpIdx]||_mpCurrentSong;
      _mpSaveSongPitch(song&&song.id,_mpPitchSemi);
    }
    if(Math.abs(total)<0.0001){
      _mpPitchMode='off';
      _mpApplyPitch();
      return true;
    }

    _mpPitchMode='loading';
    _mpApplyPitch();
    _mpEnsurePitchGraph().then(ok=>{
      if(Math.abs(_mpTotalPitch())<0.0001){
        _mpPitchMode='off';
      }else if(!ok){
        _mpPitchMode='limited';
      }else{
        _mpPitchMode=(_mpPitchGraph&&_mpPitchGraph.warmed)?'pro':'loading';
      }
      _mpApplyPitch();
      if(!ok&&save) showToast('变调处理未启动，请确认 soundtouch-processor.js 已上传');
    });
    return true;
  }
  function _mpNudgePitch(delta){
    _mpSetPitch(_mpPitchSemi+delta,true);
  }
  function _mpSetFinePitch(value,save=true){
    _mpFinePitch=_mpClampFinePitch(value);
    _mpSetPitch(_mpPitchSemi,save);
  }
  function _mpSetSpeed(value,save=true){
    _mpSpeed=_mpClampSpeed(value);
    _mpLastUserSpeedAt=Date.now();
    _mpLastUserSpeedVal=_mpSpeed;
    if(save){
      const song=_mpSongs[_mpIdx]||_mpCurrentSong;
      _mpSaveSongPitch(song&&song.id,_mpPitchSemi);
    }
    _mpApplyPitch();
  }
  function _mpApplySongPitchSettings(song,save=false){
    const settings=_mpSongPitchSettings(song);
    _mpPitchSemi=settings.transpose;
    _mpFinePitch=settings.pitch;
    _mpSpeed=_mpClampSpeed(settings.speed/100);
    _mpSetPitch(_mpPitchSemi,save);
  }
  function _mpPrepareAudioSrc(url){
    if(!_mpAudio) return url||'';
    let next=url||'';
    try{
      let mediaUrl=new URL(next,location.href);
      const isAllowedCecpAudio=mediaUrl.hostname==='cecp.it' && mediaUrl.pathname.startsWith('/upload/');
      if(isAllowedCecpAudio){
        // 保持音源地址稳定，沿用 Halo 的 Cache-Control（一年）。
        const proxyBase=window.CECP_MUSICLIB_CONFIG?.audioProxyBase;
        if(typeof proxyBase==='string'){
          const proxy=new URL(proxyBase,location.href);
          if(proxy.origin===location.origin&&proxy.pathname==='/__cecp_audio/'){
            proxy.pathname+=mediaUrl.pathname.slice('/upload/'.length);
            proxy.search=mediaUrl.search;proxy.hash=mediaUrl.hash;mediaUrl=proxy;
          }
        }
        next=mediaUrl.href;
      }
      const needsCors=mediaUrl.origin!==location.origin && isAllowedCecpAudio;
      if(needsCors){
        _mpAudio.crossOrigin='anonymous';
        _mpAudio.setAttribute('crossorigin','anonymous');
      }else if(mediaUrl.origin===location.origin){
        _mpAudio.removeAttribute('crossorigin');
        _mpAudio.crossOrigin=null;
      }else{
        _mpAudio.removeAttribute('crossorigin');
        _mpAudio.crossOrigin=null;
      }
    }catch(_){
      try{
        _mpAudio.removeAttribute('crossorigin');
        _mpAudio.crossOrigin=null;
      }catch(__){}
    }
    return next;
  }
  function _mpSetCover(src){
    const el=$('ml-mp-cover');
    const xl=$('ml-player-cover');
    const dl=$('ml-player-dock-cover');
    const nb=$('ml-nowbar-cover');
    /* 歌词页背后铺一张放大模糊的封面（Apple Music / Spotify 的做法）。
       原来那里是一块写死的深蓝渐变，跟谁在放没关系，看着像块没做完的占位板。 */
    /* 歌词页背景不再用封面。诗歌封面普遍带大字（专辑名/团名），
       糊到认不出就只剩一团脏色，糊得轻又跟歌词抢 —— 两头不讨好，
       而且大面积 blur 在手机上还费 GPU。改成纯色底 + 一点该曲主色的顶部微光，
       颜色由 --player-accent 驱动（_mpApplyPlayerAccent 已经在设），这里不用管。 */
    if(!el) return;
    if(src){
      el.innerHTML=`<img src="${src}" alt="">`;
      if(xl) xl.innerHTML=`<img src="${src}" alt="">`;
      if(dl) dl.innerHTML=`<img src="${src}" alt="">`;
      if(nb) nb.innerHTML=`<img src="${src}" alt="">`;
    }else{
      el.innerHTML='<span>♪</span>';
      if(xl) xl.innerHTML='<span>♪</span>';
      if(dl) dl.innerHTML='<span>♪</span>';
      if(nb) nb.innerHTML='<span>♪</span>';
    }
  }
  function _mpGetReturnUrl(){
    return window.location.pathname+window.location.search+window.location.hash;
  }
  function _mpRememberReturnUrl(){
    _mpReturnUrl=_mpGetReturnUrl();
  }
  function _mpRestoreReturnUrl(){
    if(!_mpReturnUrl) return;
    try{
      if(_mpGetReturnUrl()!==_mpReturnUrl){
        history.replaceState(history.state||null,'',_mpReturnUrl);
      }
    }catch(_){}
  }
  function _mpCloseExpandedFromHistory(){
    const pv=$('ml-player-view');
    _mpExpanded=false;
    if(pv){
      pv.classList.remove('open');
      pv.classList.toggle('side-collapsed',!!_mpSideCollapsed);
    }
    document.body.style.overflow='';
    _mpRestoreReturnUrl();
  }
  function _mpSetExpanded(open){
    const pv=$('ml-player-view');
    if(!pv) return;
    const wasExpanded=_mpExpanded;
    if(!open && wasExpanded && history.state && history.state.__mlPlayerView){
      try{ history.back(); }catch(e){}
      return;
    }
    _mpExpanded=!!open;
    pv.classList.toggle('open',_mpExpanded);
    pv.classList.toggle('side-collapsed',!!_mpSideCollapsed);
    document.body.style.overflow=_mpExpanded?'hidden':'';
    if(_mpExpanded&&!wasExpanded){
      _mpRememberReturnUrl();
      try{
        history.pushState(
          Object.assign({},history.state||{},{__mlPlayerView:true,__mlSongId:getSongIdFromUrl()||(_mpCurrentSong&&_mpCurrentSong.id)||''}),
          '',
          _mpReturnUrl||location.href
        );
      }catch(e){}
    }else if(!_mpExpanded&&wasExpanded){
      _mpRestoreReturnUrl();
    }
  }
  function _mpSetSideMode(mode){
    _mpSideMode=(mode==='queue')?'queue':'song';
    const tabSong=$('ml-player-tab-song');
    const tabQueue=$('ml-player-tab-queue');
    const panelSong=$('ml-player-side-song');
    const panelQueue=$('ml-player-side-queue');
    if(tabSong) tabSong.classList.toggle('active',_mpSideMode==='song');
    if(tabQueue) tabQueue.classList.toggle('active',_mpSideMode==='queue');
    if(panelSong) panelSong.hidden=_mpSideMode!=='song';
    if(panelQueue) panelQueue.hidden=_mpSideMode!=='queue';
  }
  function _mpHashColor(seed){
    const palette=['#D77A38','#C76524','#B86B47','#BA8B42','#6F9A75','#669A9C','#8C7AB8','#B96D78'];
    const text=String(seed||'CECP');
    let h=0;
    for(let i=0;i<text.length;i++) h=((h<<5)-h+text.charCodeAt(i))|0;
    return palette[Math.abs(h)%palette.length];
  }
  function _mpNormalizeHexColor(raw){
    const v=String(raw||'').trim();
    if(!v) return '';
    const hex=v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if(hex){
      let h=hex[1];
      if(h.length===3) h=h.split('').map(ch=>ch+ch).join('');
      return '#'+h.toUpperCase();
    }
    const rgb=v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
    if(rgb){
      return '#'+[rgb[1],rgb[2],rgb[3]].map(n=>Math.max(0,Math.min(255,Number(n)||0)).toString(16).padStart(2,'0')).join('').toUpperCase();
    }
    return '';
  }
  function _mpHexToRgb(hex){
    const h=_mpNormalizeHexColor(hex).slice(1);
    if(h.length!==6) return null;
    return {
      r:parseInt(h.slice(0,2),16),
      g:parseInt(h.slice(2,4),16),
      b:parseInt(h.slice(4,6),16)
    };
  }
  const _coverColorCache=new Map();
  function coverDominantColor(image){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx) throw new Error('canvas unavailable');
    ctx.drawImage(image,0,0,16,16);
    const pixels=ctx.getImageData(0,0,16,16).data,buckets=new Map();
    let total=0,red=0,green=0,blue=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]<128) continue;
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b);
      total++;red+=r;green+=g;blue+=b;
      const saturation=max?(max-min)/max:0;
      if(max<30||min>235||saturation<.15) continue;
      const key=(r>>5)+','+(g>>5)+','+(b>>5);
      const bin=buckets.get(key)||{weight:0,count:0,r:0,g:0,b:0};
      bin.weight+=.4+saturation;bin.count++;bin.r+=r;bin.g+=g;bin.b+=b;buckets.set(key,bin);
    }
    const winner=[...buckets.values()].sort((a,b)=>b.weight-a.weight)[0];
    const rgb=winner?[winner.r/winner.count,winner.g/winner.count,winner.b/winner.count]:total?[red/total,green/total,blue/total]:[242,163,107];
    return '#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function coverColorSource(src){
    if(!src) return '';
    try{return new URL(src,document.baseURI).href;}catch(_){return String(src);}
  }
  function readCoverColor(src){
    src=coverColorSource(src);
    if(_coverColorCache.has(src)) return _coverColorCache.get(src).promise;
    const entry={color:'',promise:null};_coverColorCache.set(src,entry);
    entry.promise=new Promise(resolve=>{
      const image=new Image();image.crossOrigin='anonymous';image.decoding='async';
      const finish=color=>{entry.color=color;resolve(color);};
      image.onload=()=>{try{finish(coverDominantColor(image));}catch(_){finish(_mpHashColor(src));}};
      image.onerror=()=>finish(_mpHashColor(src));image.src=src;
    });
    return entry.promise;
  }
  function applyCoverTint(image){
    if(image?.tagName!=='IMG'||!image.complete||!image.naturalWidth) return;
    const host=image.closest('.ml-tile,.ml-song-card,.ml-shelf-card[data-id],.ml-shelf-card[data-album],.ml-q-row,.ml-wp-card,#ml-wp-hero,#ml-nowbar,#ml-player-view,#ml-miniplayer');
    if(!host) return;
    const src=image.currentSrc||image.src;
    host.dataset.coverTintSource=src;
    host.style.setProperty('--ml-cover-color',_coverColorCache.get(src)?.color||_mpHashColor(src));
    host.classList.add('has-cover-tint');
    readCoverColor(src).then(color=>{
      if(!host.isConnected||host.dataset.coverTintSource!==src) return;
      host.style.setProperty('--ml-cover-color',color);
      if(coverColorSource(_mpCurrentSong?.cover)===src) _mpApplyPlayerAccent(_mpCurrentSong);
    });
  }
  function initCoverTints(){
    root.addEventListener('load',event=>applyCoverTint(event.target),true);
    root.querySelectorAll('img').forEach(applyCoverTint);
  }
  function _mpSongAccent(song){
    const fields=['scoreColor','scoreBg','scoreBackground','backgroundColor','themeColor','dominantColor','coverColor','color'];
    for(const key of fields){
      const normalized=_mpNormalizeHexColor(song&&song[key]);
      if(normalized) return normalized;
    }
    const cover=coverColorSource(song?.cover);
    if(cover&&_coverColorCache.get(cover)?.color) return _coverColorCache.get(cover).color;
    return _mpHashColor((song&&song.cover)||(song&&song.scoreIMG)||(song&&song.title)||(song&&song.id));
  }
  function _mpApplyPlayerAccent(song){
    const color=_mpSongAccent(song);
    const rgb=_mpHexToRgb(color)||{r:215,g:122,b:56};
    const soft=`rgba(${rgb.r},${rgb.g},${rgb.b},0.20)`;
    const tint=`rgba(${rgb.r},${rgb.g},${rgb.b},0.14)`;
    ['music-library','ml-miniplayer','ml-player-view','ml-nowbar','ml-playlist-panel'].forEach(id=>{
      const el=$(id);
      if(!el) return;
      el.style.setProperty('--player-accent',color);
      el.style.setProperty('--player-accent-soft',soft);
      el.style.setProperty('--player-surface-tint',tint);
    });
  }
  function _mpSetLyricsMode(open){
    _mpLyricsOpen=!!open;
    const pv=$('ml-player-view');
    if(pv){
      pv.classList.toggle('lyrics-open',_mpLyricsOpen);
      pv.setAttribute('data-player-view',_mpLyricsOpen?'lyrics':'cover');
    }
    /* 这颗按钮其实是「歌词 ↔ 队列」的二选一，不是关闭。
       原来它写「关闭歌词」、图标又是三条横线，跟左上角那颗收起播放器的并排放着，
       两颗读起来都像"关掉这一页" —— 用户原话是「左右都是关闭歌词」。
       改成按**目的地**命名：点了去哪就显示哪个，永远不出现「关闭」二字。 */
    const btn=$('ml-player-view-menu');
    if(btn){
      const toQueue=_mpLyricsOpen;                  // 歌词开着 -> 这颗按钮通往队列
      const ico=btn.querySelector('.ml-pv-ico');
      const lab=btn.querySelector('.ml-pv-label');
      if(ico) ico.innerHTML=toQueue
        ? icon('queue',17) : icon('lrc',17);
      if(lab) lab.textContent=toQueue?'队列':'歌词';
      btn.setAttribute('aria-label',toQueue?'切换到队列':'切换到歌词');
      btn.title=toQueue?'队列':'歌词';
      btn.classList.remove('is-active');            // 不再用「按下态」表达，文字已经说清楚了
    }
    const railBtns=document.querySelectorAll('#ml-player-rail .ml-player-rail-btn');
    if(railBtns[0]) railBtns[0].classList.toggle('active',_mpLyricsOpen);
    if(_mpLyricsOpen){
      if(!_mpLrc.length && _mpCurrentSong) _mpUseFallbackLyrics(_mpCurrentSong);
      else _mpRenderLrc();
      if(_mpAudio) _mpSyncLrc(_mpAudio.currentTime||0);
      requestAnimationFrame(()=>{
        const panel=$('ml-player-lyrics');
        const active=panel&&panel.querySelector('.ml-player-lrc-line.active');
        if(active) active.scrollIntoView({block:'center',behavior:'auto'});
        else if(panel) panel.scrollTop=0;
      });
    }
  }
  function _mpAddToQueue(song,silent=false){
    if(!song||!hasSongAudio(song)) return -1;
    _mpBind();
    if(!silent)_mpQueueOrigin='manual';
    let idx=_mpSongs.findIndex(x=>x.id===song.id);
    if(idx<0){
      _mpSongs.push(song);
      idx=_mpSongs.length-1;
      if(!silent) showToast('已加入播放列表');
    }else if(!silent){
      showToast('已在播放列表');
    }
    _mpRenderQueue();
    return idx;
  }
  // Library play follows its current results; a hand-arranged queue keeps its order.
  function playSongNow(song){
    if(!song||!hasSongAudio(song))return;
    _mpBind();
    if(_mpQueueOrigin==='manual'&&_mpSongs.length){
      let idx=_mpSongs.findIndex(item=>item.id===song.id);
      if(idx<0){_mpSongs.push(song);idx=_mpSongs.length-1;}
      _mpPlayIdx(idx,true);return;
    }
    if(_mpShuffle){
      _mpEnsureShuffleQueue();
      let idx=_mpSongs.findIndex(item=>item.id===song.id);
      if(idx<0){
        // 手动点播被自动队列排除的歌曲时，仅临时加入当前播放，不把同作者其他歌拉进默认队列
        _mpSongs=[song,..._mpSongs];
        idx=0;
      }
      _mpPlayIdx(idx,true);return;
    }
    const eligible=getFilteredSongs().filter(_mpIsAutoQueueEligible);
    const byId=new Map(eligible.map(item=>[item.id,item]));
    const visible=[...$('ml-list').querySelectorAll('.ml-song-card[data-id]')].map(card=>byId.get(card.dataset.id)).filter(Boolean);
    let context=visible.length===eligible.length?visible:eligible;
    if(!context.some(item=>item.id===song.id))context=[song,...context];
    _mpSongs=context;_mpQueueOrigin='auto';
    _mpPlayIdx(context.findIndex(item=>item.id===song.id),true);
  }
  // "添加到播放列表"：只入队，不播放、不打断当前播放。
  function addSongToPlaylist(song){
    return _mpAddToQueue(song,false);
  }
  function _mpRemoveQueueIndex(idx){
    if(idx<0||idx>=_mpSongs.length) return;
    _mpQueueOrigin='manual';
    const removingCurrent=idx===_mpIdx;
    _mpSongs.splice(idx,1);
    if(!_mpSongs.length){
      _mpIdx=-1;
      if(_mpAudio){_mpPlaybackController?.prepareTrack('queue-cleared');_mpPlayRequestId++;_mpAudio.pause();_mpAudio.removeAttribute('src');_mpAudio.load();}
      _mpLrc=[];_mpLrcIdx=-1;_mpRenderLrc();
      _mpSetPlayUI(false);
    }else{
      if(idx<_mpIdx) _mpIdx-=1;
      if(removingCurrent) _mpPlayIdx(Math.min(idx,_mpSongs.length-1),false);
    }
    _mpRenderQueue();
  }
  function _mpMoveQueueIndex(idx,dir){
    const next=idx+dir;
    if(idx<0||next<0||idx>=_mpSongs.length||next>=_mpSongs.length) return;
    _mpQueueOrigin='manual';
    const item=_mpSongs[idx];
    _mpSongs[idx]=_mpSongs[next];
    _mpSongs[next]=item;
    if(_mpIdx===idx) _mpIdx=next;
    else if(_mpIdx===next) _mpIdx=idx;
    _mpRenderQueue();
  }
  function _mpClearQueue(){
    _mpQueueOrigin='auto';_mpCurrentSong=null;
    _mpShufflePlayed.clear();
    _mpSongs=[];
    _mpIdx=-1;
    if(_mpAudio){_mpPlaybackController?.prepareTrack('queue-cleared');_mpPlayRequestId++;_mpAudio.pause();_mpAudio.removeAttribute('src');_mpAudio.load();}
    _mpLrc=[];_mpLrcIdx=-1;_mpRenderLrc();
    _mpSetPlayUI(false);
    _mpRenderQueue();
    showToast('播放列表已清空');
  }
  let _plCloseTimer=0,_playlistReturnNav='';
  function _mpSetPlaylistOpen(open){
    const drawer=$('ml-playlist-drawer');
    if(!drawer) return;
    clearTimeout(_plCloseTimer);
    if(open&&!root.classList.contains('ml-playlist-open')){_playlistReturnNav=root.dataset.nav||'home';syncNavActive('playlist');}
    if(!open&&root.classList.contains('ml-playlist-open')){syncNavActive(_playlistReturnNav||'home');_playlistReturnNav='';}
    root.classList.toggle('ml-playlist-open',!!open);
    if(open){
      _mpRenderPlaylist();
      drawer.hidden=false;
      /* 先脱掉 hidden、下一帧再加 .open：同一帧里 display 从 none 变过来的话
         transition 不会跑，抽屉就是"啪"地出现而不是滑上来。 */
      requestAnimationFrame(()=>requestAnimationFrame(()=>drawer.classList.add('open')));
    }else{
      drawer.classList.remove('open');
      /* 等滑下去的动画走完再 hidden，否则一撤 display 动画就被砍断 */
      _plCloseTimer=setTimeout(()=>{
        if(!drawer.classList.contains('open')) drawer.hidden=true;
      },320);
    }
  }
  /* ═══════════ 队列行（播放列表抽屉 + 播放页右栏共用一份） ═══════════
     以前这两处各写了一遍行标记：一处「序号 + 标题 + 上移/下移/移除」，
     另一处「序号 + 标题 + 移除」，改一处漏一处。这里合成一份。

     照 Spotify 的队列：封面缩略图、当前行跳动的均衡器条、
     鼠标悬停才露出的操作、拖柄排序（用指针事件，触屏也能拖）。 */

  /* 从下标 from 挪到 to。不是交换 —— 交换只对相邻位置正确，拖过好几行就乱了。
     当前曲的下标用「歌曲对象本身」重新定位，不做下标加减，队列里有重复曲目也不会错。 */
  function _mpMoveQueueTo(from,to){
    if(from===to) return;
    if(from<0||to<0||from>=_mpSongs.length||to>=_mpSongs.length) return;
    const cur=_mpSongs[_mpIdx]||null;
    _mpQueueOrigin='manual';
    const [item]=_mpSongs.splice(from,1);
    _mpSongs.splice(to,0,item);
    if(cur) _mpIdx=_mpSongs.indexOf(cur);
    _mpRenderQueue();
  }

  function _mpQueueRow(song,i){
    const row=document.createElement('div');
    row.className='ml-q-row'+(i===_mpIdx?' is-active':'');
    row.__song=song;                       // 提交排序时按对象取，不靠 id（队列可能有重复曲目）
    const sub=[song.artist||song.source||'诗歌', (getSongState(song.id).lastKey||song.origKey||'')]
      .filter(Boolean).join(' · ');
    row.innerHTML=`
      <span class="ml-q-art">
        ${song.cover?`<img src="${esc(song.cover)}" alt="" loading="lazy">`:'<span class="ml-q-art-fb">♪</span>'}
        <span class="ml-q-eq" aria-hidden="true"><i></i><i></i><i></i></span>
      </span>
      <span class="ml-q-meta">
        <strong class="ml-q-title">${esc(song.title||'未命名歌曲')}</strong>
        <small class="ml-q-sub">${esc(sub)}</small>
      </span>
      <span class="ml-q-actions">
        <button class="ml-q-btn ml-q-remove" type="button" aria-label="从队列移除">${icon('close',15)}</button>
        <button class="ml-q-btn ml-q-grip" type="button" aria-label="拖动排序" title="拖动排序">${icon('grip',15)}</button>
      </span>`;
    return row;
  }

  /* 拖动排序：拖的时候只动 DOM，松手时按 DOM 顺序一次性重建队列。
     每一步都改数组的话，_mpIdx 和正在播放的音频会跟着抖。 */
  function _mpBindQueueDrag(list){
    let dragRow=null,ph=null;
    const commit=()=>{
      const rows=[...list.querySelectorAll('.ml-q-row')];
      const cur=_mpSongs[_mpIdx]||null;
      const next=rows.map(r=>r.__song).filter(Boolean);
      if(next.length===_mpSongs.length){
        _mpQueueOrigin='manual';_mpSongs=next;
        if(cur) _mpIdx=_mpSongs.indexOf(cur);
      }
      _mpRenderQueue();
    };
    list.addEventListener('pointerdown',e=>{
      const grip=e.target.closest('.ml-q-grip');
      if(!grip) return;
      dragRow=grip.closest('.ml-q-row');
      if(!dragRow) return;
      e.preventDefault();
      try{grip.setPointerCapture(e.pointerId);}catch(_){}
      dragRow.classList.add('is-dragging');
      ph=document.createElement('div');
      ph.className='ml-q-placeholder';
      ph.style.height=dragRow.getBoundingClientRect().height+'px';
      dragRow.after(ph);
      const move=ev=>{
        if(!dragRow) return;
        const rows=[...list.querySelectorAll('.ml-q-row:not(.is-dragging)')];
        let target=null;
        for(const r of rows){
          const b=r.getBoundingClientRect();
          if(ev.clientY < b.top+b.height/2){ target=r; break; }
        }
        if(target) list.insertBefore(dragRow,target);
        else list.appendChild(dragRow);
        dragRow.after(ph);
      };
      const up=()=>{
        document.removeEventListener('pointermove',move);
        document.removeEventListener('pointerup',up);
        document.removeEventListener('pointercancel',up);
        if(dragRow) dragRow.classList.remove('is-dragging');
        if(ph&&ph.parentNode) ph.remove();
        dragRow=null; ph=null;
        commit();
      };
      document.addEventListener('pointermove',move);
      document.addEventListener('pointerup',up);
      document.addEventListener('pointercancel',up);
    });
  }

  /* 把队列铺进某个容器。分「正在播放 / 接下来播放」两段 —— Spotify 那样，
     一眼看得出当前这首在哪、后面还剩几首。 */
  function _mpRenderQueueInto(list){
    if(!list) return;
    list.innerHTML='';
    const head=(text,count)=>{
      const h=document.createElement('div');
      h.className='ml-q-sec';
      h.innerHTML=`<span>${esc(text)}</span>${count!=null?`<small>${esc(uiText('queue.songCount',count+' 首',{count}))}</small>`:''}`;
      return h;
    };
    const hasCur=_mpIdx>=0&&_mpIdx<_mpSongs.length;
    if(hasCur){
      list.appendChild(head(uiText('queue.nowPlaying','正在播放')));
      list.appendChild(_mpQueueRow(_mpSongs[_mpIdx],_mpIdx));
      const rest=_mpSongs.length-_mpIdx-1;
      if(rest>0){
        list.appendChild(head(uiText('queue.next','接下来播放'),rest));
        for(let i=_mpIdx+1;i<_mpSongs.length;i++) list.appendChild(_mpQueueRow(_mpSongs[i],i));
      }
      if(_mpIdx>0){
        list.appendChild(head(uiText('queue.played','已播过'),_mpIdx));
        for(let i=0;i<_mpIdx;i++) list.appendChild(_mpQueueRow(_mpSongs[i],i));
      }
    }else{
      list.appendChild(head(uiText('player.queue','队列'),_mpSongs.length));
      _mpSongs.forEach((song,i)=>list.appendChild(_mpQueueRow(song,i)));
    }
    if(!list.__queueWired){
      list.__queueWired=true;
      _mpBindQueueDrag(list);
      list.addEventListener('click',e=>{
        const row=e.target.closest('.ml-q-row');
        if(!row) return;
        const idx=_mpSongs.indexOf(row.__song);
        if(idx<0) return;
        if(e.target.closest('.ml-q-remove')){ _mpRemoveQueueIndex(idx); return; }
        if(e.target.closest('.ml-q-grip')) return;   // 拖柄不触发播放
        _mpPlayIdx(idx,true);
      });
    }
  }

  function _mpRenderPlaylist(){
    const list=$('ml-playlist-list');
    const empty=$('ml-playlist-empty');
    const now=$('ml-playlist-now');
    const clear=$('ml-playlist-clear');
    if(!list) return;
    const shuffle=$('ml-playlist-shuffle');
    if(shuffle){
      shuffle.querySelector('span').textContent=_mpQueueOrigin==='manual'&&_mpSongs.length?uiText('queue.shufflePlaylist','随机播放列表'):uiText('queue.shuffleAll','随机播放全部');
      shuffle.disabled=!songs.some(hasSongAudio);
    }
    if(clear) clear.disabled=!_mpSongs.length;
    if(now) now.hidden=true;            // 「正在播放」已经变成列表里的分段标题，这块不再重复一遍
    if(!_mpSongs.length){
      list.innerHTML='';
      if(empty) empty.hidden=false;
      return;
    }
    if(empty) empty.hidden=true;
    _mpRenderQueueInto(list);
  }

  function _mpSyncDetailAudio(){
    const hasAudio=!!(_mpCurrentSong&&hasSongAudio(_mpCurrentSong));
    $('ml-miniplayer')?.classList.toggle('has-mp3',hasAudio);
    const entry=detail.querySelector('.ml-practice-player-entry');
    if(entry){
      const playThis=entry.dataset.songAudio==='true'&&entry.dataset.songId!==_mpCurrentSong?.id;
      entry.dataset.playSong=playThis?entry.dataset.songId:'';
      entry.disabled=!hasAudio&&entry.dataset.songAudio!=='true';
      entry.setAttribute('aria-label',playThis?'播放此曲：'+entry.dataset.songTitle:'打开音频播放器');
      entry.innerHTML=icon('play',17)+'<span>'+(playThis?'播放此曲':'播放器')+'</span>';
    }
    const tempo=detail.querySelector('[data-act="tempo"]');
    if(tempo){
      tempo.disabled=!hasAudio;
      tempo.title=hasAudio?'当前音频：'+(_mpCurrentSong.title||''):'暂无音频';
      tempo.setAttribute('aria-describedby','ml-mp-title');
    }
  }
  function _mpRenderQueue(){
    _mpSyncDetailAudio();
    _mpSavePlayback(true);
    const box=$('ml-player-queue-list');
    const empty=$('ml-player-queue-empty');
    if(!_mpSongs.length){
      if(box) box.innerHTML='';
      if(empty) empty.hidden=false;
      _mpRenderPlaylist();
      return;
    }
    if(empty) empty.hidden=true;
    _mpRenderQueueInto(box);
    _mpRenderPlaylist();
  }
  function _mpSyncModeUI(){
    for(const id of ['ml-mp-repeat','ml-player-repeat-toggle','ml-nowbar-repeat']){
      const button=$(id);if(!button)continue;
      button.classList.toggle('on',!!_mpLoop);button.setAttribute('aria-pressed',String(!!_mpLoop));
    }
    for(const id of ['ml-mp-shuffle','ml-player-shuffle','ml-nowbar-shuffle']){
      const button=$(id);if(!button)continue;
      button.classList.toggle('on',!!_mpShuffle);button.setAttribute('aria-pressed',String(!!_mpShuffle));
      button.title=_mpShuffle?'随机播放已开启，点击关闭':'开启随机播放';
    }
  }
  function _mpEnsureShuffleQueue(){
    if(_mpQueueOrigin==='manual'&&_mpSongs.length)return;
    _mpSongs=songs.filter(_mpIsAutoQueueEligible);
    _mpQueueOrigin='auto';
    _mpIdx=_mpSongs.findIndex(song=>song.id===_mpCurrentSong?.id);
  }
  function _mpStartShuffle(){
    _mpBind();_mpEnsureShuffleQueue();
    if(!_mpSongs.length){showToast('暂无可播放的音频');return;}
    _mpShuffle=true;_mpLoop=false;_mpShufflePlayed.clear();
    _mpSyncModeUI();
    _mpPlayIdx(_mpNextIdxFrom(_mpIdx),true);
  }
  function _mpToggleShuffle(){
    _mpShuffle=!_mpShuffle;
    _mpShufflePlayed.clear();
    if(_mpShuffle){
      _mpLoop=false;
      _mpEnsureShuffleQueue();
      if(_mpCurrentSong)_mpShufflePlayed.add(_mpCurrentSong.id);
      else {_mpStartShuffle();return;}
    }
    _mpSyncModeUI();_mpRenderQueue();
    showToast(_mpShuffle?'随机播放已开启':'已恢复顺序播放');
  }
  function _mpToggleRepeat(){
    _mpLoop=!_mpLoop;if(_mpLoop)_mpShuffle=false;
    _mpSyncModeUI();_mpSavePlayback(true);
  }
  function _mpNextIdxFrom(cur){
    if(!_mpSongs.length) return 0;
    if(_mpShuffle){
      if(_mpSongs.length===1) return 0;
      if(_mpSongs[cur])_mpShufflePlayed.add(_mpSongs[cur].id);
      let remaining=_mpSongs.map((song,index)=>({song,index})).filter(({song,index})=>index!==cur&&!_mpShufflePlayed.has(song.id));
      if(!remaining.length){
        _mpShufflePlayed.clear();
        remaining=_mpSongs.map((song,index)=>({song,index})).filter(({index})=>index!==cur);
      }
      return remaining[Math.floor(Math.random()*remaining.length)].index;
    }
    let n=cur+1;
    if(n>=_mpSongs.length) n=0;
    return n;
  }
  function _mpSetPlayUI(isPlaying){
    const btn=$('ml-mp-playpause');
    const xbtn=$('ml-player-playpause');
    const stage=$('ml-mp-stage');
    if(btn){
      btn.innerHTML=isPlaying
        ? icon('pause',18)
        : icon('play',18);
    }
    if(xbtn){
      xbtn.innerHTML=isPlaying
        ? icon('pause',18)
        : icon('play',18);
    }
    if(stage) stage.classList.toggle('playing', !!isPlaying);
    /* 队列里那三根跳动的条，暂停时要停住 —— 没声音了还在跳会让人以为还在放。
       挂在根节点上而不是用兄弟选择器：队列有两个容器（抽屉 + 播放页右栏），
       而且它们在 DOM 里跟 #ml-nowbar 不是稳定的兄弟关系。 */
    root.classList.toggle('ml-mp-paused', !isPlaying);
    const nowbar=$('ml-nowbar');
    const nbtn=$('ml-nowbar-playpause');
    if(nowbar){
      nowbar.classList.toggle('is-playing',!!isPlaying);
      nowbar.classList.toggle('is-visible',!!(_mpAudio&&_mpAudio.src));
    }
    _workspaceController?.refreshNowPlaying();
    if(nbtn){
      nbtn.innerHTML=isPlaying
        ? icon('pause',18)
        : icon('play',18);
    }
  }
  function _mpParseLrc(text,song){
    const arr=[];
    String(text||'').split(/\r?\n/).forEach(line=>{
      const m=line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
      if(m){
        arr.push({ t:(+m[1])*60 + parseFloat(m[2]), tx:(m[3]||'').trim() });
      }
    });
    arr.sort((a,b)=>a.t-b.t);
    /* 不少 LRC 开头几行是「歌名 / 歌手 / 专辑」这类署名，而且是带时间戳的正常行，
       所以会被当歌词显示。播放器里紧挨着下面就是同一个歌名和歌手，等于连写两遍。
       只掐开头连续的、且与本首歌名/歌手/专辑完全相同的行；
       中间和结尾一律不动 —— 歌词里真唱到同名句子时不会被误删。 */
    if(song){
      const credits=new Set([song.title,song.artist,song.displayArtist,song.source,song.album]
        .map(v=>String(v||'').trim()).filter(Boolean));
      while(arr.length && credits.has(arr[0].tx)) arr.shift();
    }
    return arr;
  }
  /* 没歌词时播放器里显示的话。宁可明说，也不要拿副标题之类的东西冒充歌词——
     那种"歌词"跟 mp3 对不上，滚起来只会误导人。 */
  const MP_NO_LYRIC_TEXT='完咯，被你发现了，这首歌还没有歌词';
  const MP_NO_LYRIC_SHORT='还没有歌词';
  /* ⚠️ 目前没有调用者：播放器不再拿谱面歌词冒充同步歌词（见 _mpUseFallbackLyrics）。
     保留是因为「没 LRC 时静态显示谱面歌词」随时可能被要回去，改回来只要一行。 */
  function _mpExtractPlainLyrics(song){
    const lines=[];
    const strict=song&&song.align==='strict';
    const rd=v=>strict?CecpStrictAlign.strictLyricPlain(v):String(v||'').trim();  // strict: 去 @/音位空白
    const push=value=>{
      const tx=spStripTokens(value).replace(/<[^>]*>/g,'').replace(/\u00a0/g,' ').trim();
      if(tx && !lines.includes(tx)) lines.push(tx);
    };
    for(const sec of (song&&song.sections)||[]){
      if(sec&&sec.title) push(sec.title);
      for(const row of (sec&&sec.lines)||[]){
        const segs=choralPrimaryLyricSegs(row);
        const primary=[];
        const secondary=[];
        for(const seg of segs){
          if(!seg) continue;
          songLyricRows(seg).forEach((value,i)=>{const text=rd(value);if(text)(i?secondary:primary).push(text);});
        }
        push(primary.join(''));
        for(const tx of secondary) push(tx);
      }
    }
    if(!lines.length && song){
      /* 只回退到真正的歌词字段。以前还会 push(song.sub) —— sub 是副标题/词曲信息，
         顶上去就成了「凭空多出一段歌词」，而且它跟 mp3 完全对不上。宁可显示"还没有歌词"。 */
      push(song.lyrics);
      push(song.lyric);
    }
    return lines.map(tx=>({t:null,tx}));
  }
  /* 没有 LRC 时间轴（没配 lrc 字段 / 文件 404 / 解析不出时间戳）= 没有能跟 mp3 对上的歌词。
     以前这里会退回「谱面歌词」，再由 _mpSyncLrc 按歌曲时长平均分配假装滚动 ——
     结果永远对不上，唱的人反而被带偏（用户："他不会对齐mp3"）。
     现在直接走空态，让 _mpRenderLrc 显示"这首歌还没有歌词"。
     谱面歌词想看就去看谱，不在播放器里冒充同步歌词。 */
  function _mpUseFallbackLyrics(song){
    _mpLrc=[];
    _mpLrcTimed=false;
    _mpLrcIdx=-1;
    _mpRenderLrc();
  }
  function _mpSetBarLyric(text){
    for(const id of ['ml-nowbar-lyric','ml-mp-live-lyric']){
      const line=$(id);if(!line)continue;
      line.textContent=text;line.title=text;
    }
  }
  function _mpRenderLrc(){
    function paint(innerId,panelId,lineClass){
      const inner=$(innerId);
      const panel=$(panelId);
      if(!inner) return;
      inner.innerHTML='';
      if(!_mpLrc.length){
        inner.innerHTML=`<div class="${lineClass} is-empty">${MP_NO_LYRIC_TEXT}</div>`;
        _mpSetBarLyric(MP_NO_LYRIC_SHORT);
        return;
      }
      inner.classList.toggle('is-static',!_mpLrcTimed);
      _mpLrc.forEach((it,i)=>{
        const d=document.createElement('div');
        d.className=lineClass+(i===0?' active':'')+(!_mpLrcTimed?' is-static':'');
        d.textContent=it.tx || '…';
        d.addEventListener('click',()=>{
          if(_mpAudio && isFinite(_mpLrc[i].t)) _mpAudio.currentTime=_mpLrc[i].t;
        });
        inner.appendChild(d);
      });
      if(panel) panel.scrollTop=0;
    }
    paint('ml-mp-lrc-inner','ml-mp-lrc-panel','ml-mp-lrc-line');
    paint('ml-player-lyrics-inner','ml-player-lyrics','ml-player-lrc-line');
    _mpLrcIdx=0;
    _mpSetBarLyric(_mpLrc[0]?.tx || MP_NO_LYRIC_SHORT);
  }
  function _mpSyncLrc(cur,force=false){
    if(!_mpLrc.length) return;
    let idx=0;
    if(_mpLrcTimed){
      for(let i=0;i<_mpLrc.length;i++){
        if(cur>=_mpLrc[i].t) idx=i; else break;
      }
    }else{
      // No timestamped LRC: keep the lyrics moving with playback using
      // an even, duration-based estimate rather than leaving the page static.
      const dur=Number(_mpAudio&&_mpAudio.duration);
      if(Number.isFinite(dur)&&dur>0){
        const progress=Math.max(0,Math.min(0.999999,(Number(cur)||0)/dur));
        idx=Math.min(_mpLrc.length-1,Math.floor(progress*_mpLrc.length));
      }else{
        idx=Math.max(0,Math.min(_mpLrc.length-1,_mpLrcIdx<0?0:_mpLrcIdx));
      }
    }
    const needsPaint=force||idx!==_mpLrcIdx||!document.querySelector('#ml-player-lyrics-inner .active');
    if(!needsPaint) return;
    _mpLrcIdx=idx;
    function sync(innerId,panelId){
      const inner=$(innerId), panel=$(panelId);
      if(!inner || !panel) return;
      [...inner.children].forEach((el,i)=>el.classList.toggle('active', i===idx));
      const active=inner.children[idx];
      if(active){
        const y=active.offsetTop - panel.clientHeight/2 + active.clientHeight/2;
        const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(!reduceMotion&&window.gsap){
          window.gsap.to(panel,{scrollTop:Math.max(0,y),duration:.55,ease:'power3.out',overwrite:'auto'});
        }else{
          panel.scrollTo({ top: Math.max(0,y), behavior:reduceMotion?'auto':'smooth' });
        }
      }
    }
    sync('ml-mp-lrc-inner','ml-mp-lrc-panel');
    sync('ml-player-lyrics-inner','ml-player-lyrics');
    _mpSetBarLyric(_mpLrc[idx]?.tx || '…');
    if(!document.hidden)_workspaceController?.refreshNowPlaying();
  }
  function _mpFmtMs(t){
    if(t==null||!isFinite(t)) return '--:--.-';
    const m=Math.floor(t/60);
    const s=(t%60).toFixed(1).padStart(4,'0');
    return `${String(m).padStart(2,'0')}:${s}`;
  }
  function _mpParseLoopTime(value){
    const raw=String(value||'').trim();
    if(!raw) return NaN;
    if(/^\d+(?:\.\d+)?$/.test(raw)) return Math.max(0,parseFloat(raw));
    const parts=raw.split(':').map(part=>part.trim());
    if(parts.length===2 && parts.every(Boolean)){
      const m=parseInt(parts[0],10);
      const s=parseFloat(parts[1]);
      if(Number.isFinite(m)&&Number.isFinite(s)&&s>=0) return Math.max(0,m*60+s);
    }
    if(parts.length===3 && parts.every(Boolean)){
      const h=parseInt(parts[0],10);
      const m=parseInt(parts[1],10);
      const s=parseFloat(parts[2]);
      if(Number.isFinite(h)&&Number.isFinite(m)&&Number.isFinite(s)&&m>=0&&s>=0) return Math.max(0,h*3600+m*60+s);
    }
    return NaN;
  }
  function _mpSetLoopInput(which,value){
    const input=$(which==='a'?'ml-audio-loop-a-time':'ml-audio-loop-b-time');
    if(input) input.value=_mpFmtMs(value);
  }
  function _mpSyncPanelTime(){
    const time=$('ml-audio-panel-time');
    const cur=_mpAudio?(_mpAudio.currentTime||0):0;
    const dur=_mpAudio?(_mpAudio.duration||0):0;
    const text=`${_mpFmt(cur)} / ${_mpFmt(dur)}`;
    if(time) time.textContent=text;
    const scrubTime=$('ml-audio-panel-scrub-time');
    if(scrubTime) scrubTime.textContent=text;
    const seek=$('ml-audio-panel-seek');
    if(seek){
      const hasDur=isFinite(dur)&&dur>0;
      seek.disabled=!hasDur;
      if(!seek.matches(':active')) seek.value=hasDur?String(Math.round((Math.max(0,Math.min(dur,cur))/dur)*1000)):'0';
    }
    const ab=$('ml-audio-panel-ab-range');
    if(ab){
      const hasAb=_mpAbLoop&&_mpLoopIsValid()&&isFinite(dur)&&dur>0;
      ab.hidden=!hasAb;
      if(hasAb){
        const a=Math.max(0,Math.min(100,(_mpLoopA/dur)*100));
        const b=Math.max(a,Math.min(100,(_mpLoopB/dur)*100));
        ab.style.left=a.toFixed(2)+'%';
        ab.style.width=Math.max(1,b-a).toFixed(2)+'%';
      }
    }
  }
  function _mpLoopIsValid(){
    return Number.isFinite(_mpLoopA)&&Number.isFinite(_mpLoopB)&&_mpLoopB>_mpLoopA;
  }
  function _mpSetLoopMessage(text,isError=false){
    const msg=$('ml-audio-loop-message');
    if(!msg) return;
    msg.textContent=text||'';
    msg.classList.toggle('is-error',!!isError);
  }
  function _mpSyncPanelPlaybackUi(){
    const play=$('ml-audio-panel-play');
    const main=$('ml-audio-panel-main');
    const status=$('ml-audio-panel-status');
    const has=!!(_mpAudio&&_mpAudio.src);
    const playing=has&&!_mpAudio.paused;
    if(play){
      const label=play.querySelector('span');
      const stateIcon=$('ml-audio-panel-play-icon');
      if(label) label.textContent=playing?'暂停播放':'开始播放';
      if(stateIcon) stateIcon.innerHTML=playing?icon('pause',21):icon('circlePlay',21);
      play.classList.toggle('is-playing',playing);
    }
    if(main){
      main.innerHTML=playing?icon('pause',21):icon('play',21);
      main.classList.toggle('is-playing',playing);
    }
    const titleEl=$('ml-audio-panel-song-title');
    if(titleEl){
      const curSong=_mpSongs[_mpIdx]||_mpCurrentSong;
      titleEl.textContent=has&&curSong?(curSong.title||'未命名诗歌'):'未加载音频';
    }
    if(status){
      const mode=_mpPitchMode==='pro'?'SoundTouch 独立变调已启用':(_mpPitchMode==='loading'?'正在启动变调引擎…':(_mpPitchMode==='limited'?'独立变调不可用（原生播放）':(playing?'原声播放中':'已暂停')));
      status.textContent=has ? mode : '未加载音频';
    }
    const loopBtn=$('ml-audio-loop-toggle');
    if(loopBtn){
      const enabled=!!_mpAbLoop;
      loopBtn.classList.toggle('active',enabled);
      loopBtn.setAttribute('aria-pressed',String(enabled));
      loopBtn.setAttribute('aria-label',enabled?'关闭 A/B 循环':'开启 A/B 循环');
      loopBtn.title=enabled?'Loop ON · 点击关闭':'Loop OFF · 点击开启';
      const switchText=loopBtn.querySelector('.ml-audio-loop-switch-text');
      if(switchText) switchText.textContent=enabled?'ON':'OFF';
    }
    _mpSetLoopInput('a',_mpLoopA);
    _mpSetLoopInput('b',_mpLoopB);
    _mpSyncPanelTime();
    const loopRow=document.querySelector('#ml-audio-panel .ml-audio-panel-row[data-control="loop"]');
    if(loopRow) loopRow.classList.toggle('is-active',!!_mpAbLoop);
    const detectBtn=$('ml-audio-detect-key');
    if(detectBtn){
      const curSong=_mpSongs[_mpIdx]||_mpCurrentSong;
      const detecting=!!(typeof _mpDetectingKeySongId==='string'&&_mpDetectingKeySongId&&curSong?.id===_mpDetectingKeySongId);
      detectBtn.disabled=!curSong?.id||!has||detecting;
      detectBtn.textContent=detecting?'测调中…':'测调';
      detectBtn.classList.toggle('is-loading',detecting);
    }
  }
  function _mpSetPanelOpen(open){
    _mpPanelOpen=!!open;
    const panel=$('ml-audio-panel');
    const backdrop=$('ml-audio-panel-backdrop');
    if(!panel||!backdrop) return;
    panel.hidden=!_mpPanelOpen;
    backdrop.hidden=!_mpPanelOpen;
    panel.classList.toggle('open',_mpPanelOpen);
    backdrop.classList.toggle('open',_mpPanelOpen);
    if(_mpPanelOpen) _mpSetPitchUi(_mpPitchSemi,_mpPitchMode);
  }
  function _mpSetLoopPoint(which){
    if(!_mpAudio||!_mpAudio.src){
      _mpSetLoopMessage('请先打开一首可播放的 MP3。',true);
      showToast('请先打开一首可播放的 MP3');
      return;
    }
    const cur=Math.max(0,_mpAudio.currentTime||0);
    if(which==='a'){
      _mpLoopA=cur;
      _mpSetLoopMessage('已设置 A 点');
    }else{
      _mpLoopB=cur;
      _mpSetLoopMessage('已设置 B 点');
    }
    if(Number.isFinite(_mpLoopA)&&Number.isFinite(_mpLoopB)&&_mpLoopB<=_mpLoopA){
      _mpAbLoop=false;
      _mpSetLoopMessage('B 点必须晚于 A 点，请重新设置。',true);
      showToast('B 点必须晚于 A 点');
    }
    _mpSyncPanelPlaybackUi();
  }
  function _mpCommitLoopInput(which){
    const input=$(which==='a'?'ml-audio-loop-a-time':'ml-audio-loop-b-time');
    if(!input) return;
    const next=_mpParseLoopTime(input.value);
    if(!Number.isFinite(next)){
      _mpSetLoopMessage('时间格式无效，请输入 00:30.0 或秒数。',true);
      showToast('Loop 时间格式无效');
      _mpSyncPanelPlaybackUi();
      return;
    }
    if(which==='a') _mpLoopA=next;
    else _mpLoopB=next;
    if(Number.isFinite(_mpLoopA)&&Number.isFinite(_mpLoopB)&&_mpLoopB<=_mpLoopA){
      _mpAbLoop=false;
      _mpSetLoopMessage('B 点必须晚于 A 点，请重新设置。',true);
      showToast('B 点必须晚于 A 点');
    }else{
      _mpSetLoopMessage(`${which==='a'?'A':'B'} 点已更新`);
    }
    _mpSyncPanelPlaybackUi();
  }
  function _mpJumpLoopPoint(which){
    if(!_mpAudio||!_mpAudio.src) return;
    const t=which==='a'?_mpLoopA:_mpLoopB;
    if(!Number.isFinite(t)){
      _mpSetLoopMessage(`请先设置 ${which==='a'?'A':'B'} 点。`,true);
      return;
    }
    _mpAudio.currentTime=Math.max(0,Math.min(_mpAudio.duration||1e9,t));
  }
  function _mpToggleAbLoop(){
    if(_mpAbLoop){
      _mpAbLoop=false;
      _mpSetLoopMessage('循环已关闭');
      _mpSyncPanelPlaybackUi();
      return;
    }
    if(!_mpLoopIsValid()){
      _mpAbLoop=false;
      _mpSetLoopMessage('请先设置有效的 A/B 区间，且 B 必须晚于 A。',true);
      showToast('请先设置有效的 A/B 循环');
      _mpSyncPanelPlaybackUi();
      return;
    }
    _mpAbLoop=true;
    _mpSetLoopMessage('循环已开启');
    _mpSyncPanelPlaybackUi();
  }
  function _mpClearAbLoop(){
    _mpAbLoop=false;
    _mpLoopA=0;
    _mpLoopB=30;
    _mpSetLoopMessage('循环已清除');
    _mpSyncPanelPlaybackUi();
  }
  function _mpUseCurrentForLoop(){
    if(!_mpAudio||!_mpAudio.src){
      _mpSetLoopMessage('请先打开一首可播放的 MP3。',true);
      showToast('请先打开一首可播放的 MP3');
      return;
    }
    const cur=Math.max(0,_mpAudio.currentTime||0);
    if(!Number.isFinite(_mpLoopA)){
      _mpLoopA=cur;
      _mpSetLoopMessage('已用当前位置设置 A 点');
    }else{
      _mpLoopB=cur;
      _mpSetLoopMessage('已用当前位置设置 B 点');
    }
    if(Number.isFinite(_mpLoopA)&&Number.isFinite(_mpLoopB)&&_mpLoopB<=_mpLoopA){
      _mpAbLoop=false;
      _mpSetLoopMessage('B 点必须晚于 A 点，请重新设置。',true);
      showToast('B 点必须晚于 A 点');
    }
    _mpSyncPanelPlaybackUi();
  }
  function _mpSwapLoopPoints(){
    const oldA=_mpLoopA;
    _mpLoopA=_mpLoopB;
    _mpLoopB=oldA;
    if(Number.isFinite(_mpLoopA)&&Number.isFinite(_mpLoopB)&&_mpLoopB<=_mpLoopA){
      _mpAbLoop=false;
      _mpSetLoopMessage('交换后 B 点不晚于 A 点，循环已关闭。',true);
    }else{
      _mpSetLoopMessage('A/B 点已交换');
    }
    _mpSyncPanelPlaybackUi();
  }
  function _mpResetAudioPractice(){
    _mpPitchSemi=0;
    _mpFinePitch=0;
    _mpSpeed=1;
    _mpPitchMode='off';
    _mpClearAbLoop();
    const song=_mpSongs[_mpIdx]||_mpCurrentSong;
    _mpSaveSongPitch(song&&song.id,0);
    _mpApplyPitch();
    showToast('练习设置已全部重置');
  }
  let _mpPlaybackController=null;
  let _mpAudioResumePromise=null;
  const _mpPlaybackTrace=[];
  let _mpLastTraceTime=0;
  function _mpRecordPlayback(event,progress=false){
    if(!_mpAudio) return;
    const now=Date.now();
    if(progress&&now-_mpLastTraceTime<15000) return;
    _mpLastTraceTime=now;
    const time=Number.isFinite(_mpAudio.currentTime)?_mpAudio.currentTime:0;
    let bufferedEnd=null;
    try{
      const ranges=_mpAudio.buffered;
      for(let index=0;index<ranges.length;index++){
        if(ranges.start(index)<=time&&ranges.end(index)>=time){ bufferedEnd=ranges.end(index); break; }
      }
    }catch(_){}
    _mpPlaybackTrace.push({
      at:new Date(now).toISOString(),event,hidden:document.hidden,
      song:(_mpCurrentSong||_mpSongs[_mpIdx])?.id||'',
      time,duration:Number.isFinite(_mpAudio.duration)?_mpAudio.duration:null,
      paused:_mpAudio.paused,ended:_mpAudio.ended,
      readyState:_mpAudio.readyState,networkState:_mpAudio.networkState,
      bufferedEnd,errorCode:_mpAudio.error?.code||null,
      context:_mpAudioCtx?.state||'native',rate:_mpAudio.playbackRate,
      transpose:_mpPitchSemi,pitch:_mpFinePitch,pitchMode:_mpPitchMode,online:navigator.onLine
    });
    if(_mpPlaybackTrace.length>60) _mpPlaybackTrace.shift();
  }
  function _mpPlaybackReport(){
    _mpRecordPlayback('report');
    return {
      schema:1,appVersion:ML_VER,userAgent:navigator.userAgent,
      standalone:!!navigator.standalone||!!window.matchMedia?.('(display-mode: standalone)')?.matches,
      viewport:_viewportLayout?.getState()||null,
      audioSession:navigator.audioSession?.type||'unavailable',
      mediaSession:navigator.mediaSession?.playbackState||'unavailable',
      recovery:_mpPlaybackController?.getState()||null,
      entries:_mpPlaybackTrace.slice()
    };
  }
  function _mpSavePlaybackReport(){
    const blob=new Blob([JSON.stringify(_mpPlaybackReport(),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download='CECP-playback-diagnostics.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    showToast('已准备保存播放诊断；文件仅含设备和播放状态，不会自动上传');
  }
  function _mpResumeAudioContext(context){
    const audioContext=_mpAudioCtx;
    if(!audioContext||!['suspended','interrupted'].includes(audioContext.state)) return Promise.resolve(true);
    if(_mpAudioResumePromise) return _mpAudioResumePromise;
    let recovery;
    try{ recovery=audioContext.resume(); }catch(error){ recovery=Promise.reject(error); }
    _mpAudioResumePromise=Promise.resolve(recovery).then(()=>audioContext.state==='running').catch(error=>{
      console.warn('[musiclib] audio context recovery failed',context,error);
      return false;
    }).finally(()=>{ _mpAudioResumePromise=null; });
    return _mpAudioResumePromise;
  }
  function _mpRecoverActiveAudio(){
    if(_mpPlaybackController)return _mpPlaybackController.recover(document.hidden?'background':'visible');
    if(!_mpAudio) return Promise.resolve(false);
    if(_mpAudio.ended){_mpHandleEnded();return Promise.resolve(true);}
    if(_mpAudio.paused) return Promise.resolve(false);
    return _mpResumeAudioContext(document.hidden?'background':'foreground');
  }
  function _mpBindAudioContextLifecycle(audioContext){
    if(_mpPlaybackController){_mpPlaybackController.refreshContext();return;}
    audioContext.addEventListener('statechange',()=>{
      _mpRecordPlayback('context-state');
      return _mpRecoverActiveAudio();
    });
  }
  function _mpSyncPlaybackRate(){
    if(!_mpAudio)return;
    const rate=_mpClampSpeed(_mpAudio.playbackRate);
    if(typeof _mpLastUserSpeedAt==='number'&&_mpLastUserSpeedAt&&Date.now()-_mpLastUserSpeedAt<600&&Math.abs(rate-_mpLastUserSpeedVal)>0.01&&(typeof _mpLastRateWarnAt!=='number'||Date.now()-_mpLastRateWarnAt>30000)){
      _mpLastRateWarnAt=Date.now();
      showToast('检测到浏览器倍速扩展正在覆盖播放速度，请将本站加入插件排除列表');
    }
    if(Math.abs(rate-_mpSpeed)>.001){_mpSpeed=rate;_mpApplyPitch();}
    _mpSyncMediaSession();
  }
  function _mpBindAudioLifecycle(){
    const flush=()=>{
      if(_mpAudio?.ended)_mpHandleEnded();
      else if(!_mpPlaybackController)void _mpRecoverActiveAudio();
      _mpFlushSongUi();
      if(!document.hidden)_workspaceController?.refreshNowPlaying();
    };
    document.addEventListener('visibilitychange',()=>{_mpRecordPlayback('visibilitychange');flush();});
    window.addEventListener('pageshow',()=>{_mpRecordPlayback('pageshow');flush();});
    window.addEventListener('pagehide',()=>_mpRecordPlayback('pagehide'));
    if(window.CECPPlaybackController){
      _mpPlaybackController=window.CECPPlaybackController.create({
        audio:_mpAudio,getAudioContext:()=>_mpAudioCtx,getAudioSession:()=>navigator.audioSession,
        onDiagnostic:event=>_mpRecordPlayback('controller:'+event),
        onState:state=>{
          if(state.phase==='needs-user')showToast(uiText('player.resumeRequired','播放被中断，请点播放继续'));
          if(!document.hidden){_mpSetPlayUI(!state.paused&&state.wantsPlayback);_mpSyncPanelPlaybackUi();}
          _mpSyncMediaSession();
        }
      });
    }
    ['loadstart','loadedmetadata','play','playing','pause','ended','waiting','stalled','error','emptied','suspend'].forEach(event=>{
      _mpAudio.addEventListener(event,()=>_mpRecordPlayback(event));
    });
  }
  function _mpSyncMediaSession(){
    const session=navigator.mediaSession;
    if(!session||!_mpAudio) return;
    try{
      session.playbackState=!_mpAudio.src?'none':(_mpAudio.paused?'paused':'playing');
      if(typeof session.setPositionState!=='function') return;
      const duration=_mpAudio.duration;
      if(!Number.isFinite(duration)||duration<=0){
        session.setPositionState();
        return;
      }
      session.setPositionState({
        duration,
        position:Math.max(0,Math.min(duration,_mpAudio.currentTime||0)),
        playbackRate:_mpAudio.playbackRate||1
      });
    }catch(error){ console.warn('[musiclib] media session update failed',error); }
  }
  function _mpUpdateMediaMetadata(song){
    if(!navigator.mediaSession||!window.MediaMetadata||!song) return;
    try{
      navigator.mediaSession.metadata=new window.MediaMetadata({
        title:song.title||'CECP Music Library',
        artist:song.artist||song.source||'',
        album:song.album||'CECP Music Library',
        artwork:song.cover?[{src:new URL(resolveMediaUrl(song.cover),document.baseURI).href}]:[]
      });
    }catch(error){ console.warn('[musiclib] media metadata update failed',error); }
  }
  function _mpMediaSeekTo(time){
    if(!_mpAudio||!_mpAudio.src||!Number.isFinite(time)) return;
    const duration=_mpAudio.duration;
    if(!Number.isFinite(duration)||duration<=0) return;
    _mpAudio.currentTime=Math.max(0,Math.min(duration,time));
    _mpSyncMediaSession();
  }
  function _mpBindMediaSession(){
    try{
      if(navigator.audioSession) navigator.audioSession.type='playback';
    }catch(error){ console.warn('[musiclib] audio session setup failed',error); }
    const session=navigator.mediaSession;
    if(!session||typeof session.setActionHandler!=='function') return;
    const actions={
      play:()=>_mpRequestPlay('media-session'),
      pause:()=>_mpPausePlayback('media-session'),
      previoustrack:()=>_mpPlayIdx(_mpIdx-1,true),
      nexttrack:()=>_mpPlayIdx(_mpNextIdxFrom(_mpIdx),true),
      seekto:details=>_mpMediaSeekTo(details.seekTime),
      seekbackward:details=>_mpMediaSeekTo((_mpAudio?.currentTime||0)-(details.seekOffset||15)),
      seekforward:details=>_mpMediaSeekTo((_mpAudio?.currentTime||0)+(details.seekOffset||15))
    };
    Object.entries(actions).forEach(([action,handler])=>{
      try{ session.setActionHandler(action,handler); }catch(error){
        if(error.name!=='NotSupportedError') console.warn('[musiclib] media action unavailable',action,error);
      }
    });
  }
  function _mpHandlePlayError(err,context){
    _mpRecordPlayback('play-error:'+(err?.name||'Error'));
    if(err&&err.name==='AbortError') return;
    try{ console.warn('[musiclib] audio play failed',context||'',err); }catch(_){}
    const name=err&&err.name;
    if(name==='NotAllowedError'){
      showToast('播放被浏览器拦截，请再点一次播放');
    }else if(name==='NotSupportedError'){
      showToast('音频格式暂时无法播放');
    }else{
      showToast('音频还没准备好，请再点一次');
    }
    _mpSetPlayUI(false);
    _mpSyncPanelPlaybackUi();
  }
  function _mpRequestPlay(context){
    if(!_mpAudio||!_mpAudio.src) return Promise.resolve(false);
    if(_mpPlaybackController)return _mpPlaybackController.play(context||'play');
    _mpRecordPlayback('play-request:'+(context||'play'));
    const req=++_mpPlayRequestId;
    // Assigning src already starts resource selection. Repeated load() calls reset
    // that transition and can abort a pending play when the page is in the background.
    void _mpResumeAudioContext(context||'play');
    try{
      const p=_mpAudio.play();
      if(p&&typeof p.then==='function'){
        return p.then(()=>true).catch(err=>{
          if(req===_mpPlayRequestId) _mpHandlePlayError(err,context);
          return false;
        });
      }
      return Promise.resolve(true);
    }catch(err){
      _mpHandlePlayError(err,context);
      return Promise.resolve(false);
    }
  }
  function _mpPausePlayback(context){
    if(!_mpAudio)return;
    _mpPlayRequestId++;
    if(_mpPlaybackController)_mpPlaybackController.pause(context||'user');
    else{_mpRecordPlayback('pause-request:'+(context||'user'));_mpAudio.pause();}
  }
  function _mpTogglePlayback(context){
    if(!_mpAudio||!_mpAudio.src)return;
    if(_mpAudio.paused)void _mpRequestPlay(context||'toggle');
    else _mpPausePlayback(context||'toggle');
  }
  function _mpHandleAbLoop(){
    if(!_mpAbLoop||!_mpLoopIsValid()||!_mpAudio||!_mpAudio.src) return;
    if((_mpAudio.currentTime||0)>=_mpLoopB){
      _mpAudio.currentTime=Math.max(0,_mpLoopA||0);
      if(_mpAudio.paused) void _mpRequestPlay('ab-loop');
    }
  }
  function _mpHandleEnded(){
    // A delayed ended event can arrive after visibility recovery already changed src.
    if(!_mpAudio||!_mpAudio.ended) return;
    if(_mpLoop){
      _mpAudio.currentTime=0;
      void _mpRequestPlay('repeat');
    }else{
      _mpPlayIdx(_mpNextIdxFrom(_mpIdx),true);
    }
  }
  function _mpBind(){
    if(_mpAudio) return;
    _mpAudio=$('ml-mp-audio');
    if(!_mpAudio) return;
    _mpAudio.preload='auto';
    _mpBindAudioLifecycle();
    _mpBindMediaSession();
    ['durationchange','seeked','emptied'].forEach(event=>_mpAudio.addEventListener(event,_mpSyncMediaSession));
    _mpAudio.addEventListener('ratechange',_mpSyncPlaybackRate);
    const mv=$('ml-mp-vol'); if(mv) mv.value=String(_mpAudio.volume||1);
    const dv=$('ml-player-dock-vol'); if(dv) dv.value=String(_mpAudio.volume||1);

    _mpAudio.addEventListener('loadedmetadata',()=>{
      $('ml-mp-dur').textContent=_mpFmt(_mpAudio.duration);
      const xd=$('ml-player-dur'); if(xd) xd.textContent=_mpFmt(_mpAudio.duration);
      const nd=$('ml-nowbar-dur'); if(nd) nd.textContent=_mpFmt(_mpAudio.duration);
      _mpSyncPanelTime();
      _mpSyncMediaSession();
    });
    _mpAudio.addEventListener('timeupdate',()=>{
      _mpRecordPlayback('progress',true);
      _mpSavePlayback();
      $('ml-mp-cur').textContent=_mpFmt(_mpAudio.currentTime);
      const xc=$('ml-player-cur'); if(xc) xc.textContent=_mpFmt(_mpAudio.currentTime);
      const dur=_mpAudio.duration||0;
      $('ml-mp-fill').style.width=dur?((_mpAudio.currentTime/dur)*100)+'%':'0%';
      const xf=$('ml-player-fill'); if(xf) xf.style.width=dur?((_mpAudio.currentTime/dur)*100)+'%':'0%';
      const nf=$('ml-nowbar-fill'); if(nf) nf.style.width=dur?((_mpAudio.currentTime/dur)*100)+'%':'0%';
      const nc=$('ml-nowbar-cur'); if(nc) nc.textContent=_mpFmt(_mpAudio.currentTime);
      _mpSyncLrc(_mpAudio.currentTime);
      _mpHandleAbLoop();
      _mpSyncPanelTime();
      _mpSyncMediaSession();
    });
    _mpAudio.addEventListener('play',()=>{
      if(!_mpPlaybackController)void _mpResumeAudioContext('play-event');
      _mpSetPlayUI(true);
      _mpSyncPanelPlaybackUi();
      _mpSyncMediaSession();
    });
    _mpAudio.addEventListener('seeked',()=>_mpSavePlayback(true));
    _mpAudio.addEventListener('volumechange',()=>_mpSavePlayback(true));
    _mpAudio.addEventListener('pause',()=>{_mpSavePlayback(true);_mpSetPlayUI(false);_mpSyncPanelPlaybackUi();_mpSyncMediaSession();});
    _mpAudio.addEventListener('ended',_mpHandleEnded);

    $('ml-mp-playpause')?.addEventListener('click',()=>_mpTogglePlayback('mini'));
    $('ml-player-playpause')?.addEventListener('click',()=>_mpTogglePlayback('player'));
    $('ml-nowbar-playpause')?.addEventListener('click',()=>_mpTogglePlayback('nowbar'));
    $('ml-mp-prev')?.addEventListener('click',()=>_mpPlayIdx(_mpIdx-1,true));
    $('ml-mp-next')?.addEventListener('click',()=>_mpPlayIdx(_mpNextIdxFrom(_mpIdx),true));
    $('ml-player-prev')?.addEventListener('click',()=>_mpPlayIdx(_mpIdx-1,true));
    $('ml-player-next')?.addEventListener('click',()=>_mpPlayIdx(_mpNextIdxFrom(_mpIdx),true));
    $('ml-nowbar-prev')?.addEventListener('click',()=>_mpPlayIdx(_mpIdx-1,true));
    $('ml-nowbar-next')?.addEventListener('click',()=>_mpPlayIdx(_mpNextIdxFrom(_mpIdx),true));
    $('ml-mp-seek-back')?.addEventListener('click',()=>{
      if(!_mpAudio.src) return;
      _mpAudio.currentTime=Math.max(0, (_mpAudio.currentTime||0)-15);
    });
    $('ml-mp-seek-fwd')?.addEventListener('click',()=>{
      if(!_mpAudio.src) return;
      _mpAudio.currentTime=Math.min(_mpAudio.duration||1e9, (_mpAudio.currentTime||0)+15);
    });
    for(const id of ['ml-mp-repeat','ml-player-repeat-toggle'])$(id)?.addEventListener('click',_mpToggleRepeat);
    for(const id of ['ml-mp-shuffle','ml-player-shuffle','ml-nowbar-shuffle'])$(id)?.addEventListener('click',_mpToggleShuffle);
    $('ml-nowbar-repeat')?.addEventListener('click',_mpToggleRepeat);
    $('ml-nowbar-queue')?.addEventListener('click',e=>{
      e.stopPropagation();
      _mpSetPlaylistOpen(true);
    });
    $('ml-mp-pitch-open')?.addEventListener('click',e=>{e.stopPropagation();_mpSetPanelOpen(true);});
    $('ml-player-pitch-open')?.addEventListener('click',e=>{e.stopPropagation();_mpSetPanelOpen(true);});
    $('ml-audio-panel-backdrop')?.addEventListener('click',()=>_mpSetPanelOpen(false));
    $('ml-audio-panel-close')?.addEventListener('click',()=>_mpSetPanelOpen(false));
    $('ml-audio-panel-play')?.addEventListener('click',()=>_mpTogglePlayback('audio-panel'));
    $('ml-audio-panel-main')?.addEventListener('click',()=>_mpTogglePlayback('audio-panel-main'));
    $('ml-audio-panel-prev')?.addEventListener('click',()=>_mpPlayIdx(_mpIdx-1,true));
    $('ml-audio-panel-back')?.addEventListener('click',()=>{ if(_mpAudio?.src) _mpAudio.currentTime=Math.max(0,(_mpAudio.currentTime||0)-5); });
    $('ml-audio-panel-forward')?.addEventListener('click',()=>{ if(_mpAudio?.src) _mpAudio.currentTime=Math.min(_mpAudio.duration||1e9,(_mpAudio.currentTime||0)+5); });
    $('ml-audio-panel-next')?.addEventListener('click',()=>_mpPlayIdx(_mpNextIdxFrom(_mpIdx),true));
    $('ml-audio-panel-seek')?.addEventListener('input',e=>{
      const dur=_mpAudio?.duration;
      if(!_mpAudio?.src||!isFinite(dur)||dur<=0) return;
      _mpAudio.currentTime=(Math.max(0,Math.min(1000,Number(e.target.value)||0))/1000)*dur;
      _mpSyncPanelTime();
    });
    $('ml-audio-transpose-sync')?.addEventListener('click',()=>{
      const song=_mpSongs[_mpIdx]||_mpCurrentSong;
      const audioBaseKey=_mpGetSongAudioKey(song).key;
      if(!song||!audioBaseKey||!_activeDetailKey) return;
      const st=_mpCalcAudioSyncSemitones(audioBaseKey,_activeDetailKey);
      if(st===null) return;
      _mpSetPitch(st,true);
    });
    $('ml-audio-base-key')?.addEventListener('change',e=>{
      const song=_mpSongs[_mpIdx]||_mpCurrentSong;
      if(!song?.id) return;
      _mpSetSongAudioKey(song.id,e.target.value,'manual');
    });
    $('ml-audio-detect-key')?.addEventListener('click',()=>{ void _mpDetectCurrentSongKey(); });
    $('ml-audio-panel-help')?.addEventListener('click',()=>showToastAction('熄屏中断后请保存诊断','保存播放诊断',_mpSavePlaybackReport,12000));
    $('ml-audio-transpose-down')?.addEventListener('click',()=>_mpNudgePitch(-1));
    $('ml-audio-transpose-up')?.addEventListener('click',()=>_mpNudgePitch(1));
    $('ml-audio-transpose-reset')?.addEventListener('click',()=>_mpSetPitch(0,true));
    $('ml-audio-transpose-range')?.addEventListener('input',e=>_mpSetPitch(e.target.value,true));
    $('ml-audio-pitch-down')?.addEventListener('click',()=>_mpSetFinePitch(_mpFinePitch-1,true));
    $('ml-audio-pitch-up')?.addEventListener('click',()=>_mpSetFinePitch(_mpFinePitch+1,true));
    $('ml-audio-pitch-reset')?.addEventListener('click',()=>_mpSetFinePitch(0,true));
    $('ml-audio-pitch-range')?.addEventListener('input',e=>_mpSetFinePitch(e.target.value,true));
    $('ml-audio-speed-down')?.addEventListener('click',()=>_mpSetSpeed(_mpSpeed-0.05,true));
    $('ml-audio-speed-up')?.addEventListener('click',()=>_mpSetSpeed(_mpSpeed+0.05,true));
    $('ml-audio-speed-reset')?.addEventListener('click',()=>_mpSetSpeed(1,true));
    $('ml-audio-speed-range')?.addEventListener('input',e=>_mpSetSpeed((parseInt(e.target.value,10)||100)/100,true));
    document.querySelectorAll('.ml-audio-speed-presets button').forEach(btn=>{
      btn.addEventListener('click',()=>_mpSetSpeed(btn.dataset.speed,true));
    });
    $('ml-audio-loop-toggle')?.addEventListener('click',_mpToggleAbLoop);
    $('ml-audio-loop-reset')?.addEventListener('click',_mpClearAbLoop);
    $('ml-audio-loop-a')?.addEventListener('click',()=>_mpSetLoopPoint('a'));
    $('ml-audio-loop-b')?.addEventListener('click',()=>_mpSetLoopPoint('b'));
    $('ml-audio-loop-a-time')?.addEventListener('change',()=>_mpCommitLoopInput('a'));
    $('ml-audio-loop-b-time')?.addEventListener('change',()=>_mpCommitLoopInput('b'));
    $('ml-audio-loop-a-time')?.addEventListener('keydown',e=>{ if(e.key==='Enter') _mpCommitLoopInput('a'); });
    $('ml-audio-loop-b-time')?.addEventListener('keydown',e=>{ if(e.key==='Enter') _mpCommitLoopInput('b'); });
    $('ml-audio-loop-a-jump')?.addEventListener('click',()=>_mpJumpLoopPoint('a'));
    $('ml-audio-loop-b-jump')?.addEventListener('click',()=>_mpJumpLoopPoint('b'));
    $('ml-audio-loop-use-current')?.addEventListener('click',_mpUseCurrentForLoop);
    $('ml-audio-loop-swap')?.addEventListener('click',_mpSwapLoopPoints);
    $('ml-audio-reset-all')?.addEventListener('click',_mpResetAudioPractice);
    /* 音量原来自己占一整行（37px + 上下间隙 ≈ 55px），而且只有 130px 宽、孤零零贴在左下角。
       挪进控件行右侧：那一行本来就大片空着（传输键居中，两边全是留白）。
       只搬 DOM 不改任何监听器 —— 上面那些 $('ml-mp-vol') 拿的还是同一个节点。 */
    (function moveVolumeIntoControls(){
      const vol=root.querySelector('#ml-miniplayer > .pl-vol-wrap');
      const ctl=root.querySelector('#ml-miniplayer > .pl-controls');
      if(vol&&ctl) ctl.appendChild(vol);
    })();

    /* 歌词面板从 #ml-mp-stage 里提出来，变成 #ml-miniplayer 的直接子节点。
       原来它跟封面并排关在 stage 那一行里：封面 104px、它 1027px，
       而歌词一行也就两百来 px 宽，右边三分之二长期空着。
       提出来之后就能用 grid 把整张卡分成左右两栏 ——
       左栏封面+信息+进度+控件，右栏整块给歌词，宽屏下不再有空档。
       只搬节点不动内部结构：#ml-mp-lrc-inner 和那些 .ml-mp-lrc-line 全都原样，
       _mpRenderLrc / _mpSyncLrc 拿的还是同一个 id，一行都不用改。 */
    (function liftLyricsOutOfStage(){
      const panel=root.querySelector('#ml-mp-stage > #ml-mp-lrc-panel');
      const mp=root.querySelector('#ml-miniplayer');
      if(panel&&mp) mp.appendChild(panel);
    })();

    $('ml-mp-vol')?.addEventListener('input',e=>{
      const v=parseFloat(e.target.value||'1');
      _mpAudio.volume=v;
      const dv=$('ml-player-dock-vol'); if(dv) dv.value=String(v);
    });
    $('ml-player-dock-vol')?.addEventListener('input',e=>{
      const v=parseFloat(e.target.value||'1');
      _mpAudio.volume=v;
      const mv=$('ml-mp-vol'); if(mv) mv.value=String(v);
    });
    document.querySelector('.pl-progress-bar')?.addEventListener('click',e=>{
      if(!_mpAudio.src || !_mpAudio.duration) return;
      const r=e.currentTarget.getBoundingClientRect();
      const p=Math.max(0, Math.min(1, (e.clientX-r.left)/r.width));
      _mpAudio.currentTime=_mpAudio.duration*p;
    });
    $('ml-player-progress')?.addEventListener('click',e=>{
      if(!_mpAudio.src || !_mpAudio.duration) return;
      const r=e.currentTarget.getBoundingClientRect();
      const p=Math.max(0, Math.min(1, (e.clientX-r.left)/r.width));
      _mpAudio.currentTime=_mpAudio.duration*p;
    });
    $('ml-nowbar-progress')?.addEventListener('click',e=>{
      if(!_mpAudio.src || !_mpAudio.duration) return;
      const r=e.currentTarget.getBoundingClientRect();
      const p=Math.max(0, Math.min(1, (e.clientX-r.left)/r.width));
      _mpAudio.currentTime=_mpAudio.duration*p;
    });
    $('ml-nowbar-expand')?.addEventListener('click',(e)=>{
      e.stopPropagation();
      _mpSetExpanded(true);
      _mpSetLyricsMode(true);
    });
    /* 播放条的点击分两块，照 Spotify 的分法：
         封面 / 歌名歌手  -> 直接进这首歌的谱面（Spotify 点曲名进歌曲页的那个位置）
         其余空白        -> 展开全屏播放页
       原来整条都是「展开播放页」，于是播放中想看谱得走两步：
       先点开全屏播放器，再点右上角看谱。现在点歌名一步到位。 */
    /* 点播放条（按钮和进度条除外）一律打开全屏播放页 —— 所有音乐 App 都是这个规则。
       上一版按 Spotify 桌面端的分法做成「点歌名进歌曲页 / 点空白展开播放器」，
       在手机上直接把路堵死了：展开按钮在窄屏是 display:none，
       而封面 + 歌名占掉了整条里所有非按钮的区域，
       于是点哪儿都进练习页，歌词页反倒没有入口。
       进练习页改由播放页右上那颗「练习」负责，一条路一个去处，不猜。 */
    $('ml-nowbar')?.addEventListener('click',e=>{
      if(e.target.closest('.ml-nowbar-btn, #ml-nowbar-progress')) return;
      _mpSetExpanded(true);
    });
    $('ml-mp-expand')?.addEventListener('click',(e)=>{
      e.preventDefault();
      e.stopPropagation();
      _mpSideCollapsed=true;
      _mpSetLyricsMode(true);
      _mpSetExpanded(true);
      requestAnimationFrame(()=>{
        const pv=$('ml-player-view');
        if(pv){
          pv.classList.add('open','lyrics-open','side-collapsed');
          pv.setAttribute('data-player-view','lyrics');
        }
        _mpSyncLrc(_mpAudio?.currentTime||0,true);
      });
    });
    $('ml-player-view-close')?.addEventListener('click',()=>_mpSetExpanded(false));
    /* 从全屏播放器/歌词页直接进这首歌的谱面。
       原来这里只有「收起播放器」和「歌词开关」—— 队列点一首歌进来就停在歌词页，
       想看谱只能收起播放器、回列表、再自己找一遍那首歌。
       先收起再开详情：详情是全屏接管，播放器不收起会压在它上面。 */
    $('ml-player-view-score')?.addEventListener('click',()=>{
      const song=_mpCurrentSong||_mpSongs[_mpIdx];
      if(!song) return;
      if(detail.classList.contains('open')&&_activeDetailSongId===song.id){
        _mpSetExpanded(false);
        return;
      }
      // 保留播放器的历史记录，练习页另占一层；返回时自然回到原来的播放页。
      _mpCloseExpandedFromHistory();
      openDetail(song,{fromPlayer:true});
    });
    $('ml-player-view')?.addEventListener('click',e=>{ if(e.target.id==='ml-player-view') _mpSetExpanded(false); });
    $('ml-player-tab-song')?.addEventListener('click',()=>{_mpSideCollapsed=false;_mpSetLyricsMode(false);_mpSetSideMode('song');_mpSetExpanded(true);});
    $('ml-player-tab-queue')?.addEventListener('click',()=>{_mpSideCollapsed=false;_mpSetLyricsMode(false);_mpSetSideMode('queue');_mpSetExpanded(true);});
    $('ml-player-view-menu')?.addEventListener('click',()=>{
      _mpSetExpanded(true);
      const next=!_mpLyricsOpen;
      if(!next){
        _mpSideCollapsed=false;
        /* 按钮写着「队列」，就得真的打开队列。
           原来这里写死 'song' —— 于是点「队列」打开的是「歌曲信息」面板，
           而切到队列的那两个页签在这个状态下又被 CSS 藏了，
           结果是「点了队列既没看到队列，也不知道怎么回歌词」。 */
        _mpSetSideMode('queue');
      }
      _mpSetLyricsMode(next);
    });
    const railBtns=document.querySelectorAll('#ml-player-rail .ml-player-rail-btn');
    if(railBtns[0]){
      railBtns[0].addEventListener('click',()=>{
        _mpSetExpanded(true);
        _mpSetLyricsMode(true);
      });
    }
    if(railBtns[1]){
      railBtns[1].addEventListener('click',()=>{
        _mpSideCollapsed=false;
        _mpSetLyricsMode(false);
        _mpSetSideMode('queue');
        _mpSetExpanded(true);
      });
    }
    document.addEventListener('keydown',e=>{
      const t=e.target;
      const typing=t&&((t.tagName==='INPUT')||(t.tagName==='TEXTAREA')||t.isContentEditable);
      if(e.key==='Escape'&&_mpPanelOpen){
        _mpSetPanelOpen(false);
        return;
      }
      if(e.key==='Escape'&&_mpExpanded){
        _mpSetExpanded(false);
        return;
      }
      if(typing || !_mpAudio) return;
      if(e.code==='Space'){
        e.preventDefault();
        _mpTogglePlayback('keyboard');
      }else if(e.key==='ArrowRight'){
        if(!_mpAudio.src) return;
        _mpAudio.currentTime=Math.min(_mpAudio.duration||1e9, (_mpAudio.currentTime||0)+5);
      }else if(e.key==='ArrowLeft'){
        if(!_mpAudio.src) return;
        _mpAudio.currentTime=Math.max(0, (_mpAudio.currentTime||0)-5);
      }else if((e.key==='ArrowUp' || e.key==='ArrowDown') && _mpExpanded){
        const delta=e.key==='ArrowUp'?0.05:-0.05;
        const v=Math.max(0,Math.min(1,(_mpAudio.volume||0)+delta));
        _mpAudio.volume=v;
        const mv=$('ml-mp-vol'); if(mv) mv.value=String(v);
        const dv=$('ml-player-dock-vol'); if(dv) dv.value=String(v);
      }else if((e.key==='q'||e.key==='Q') && _mpExpanded){
        _mpSideCollapsed=false;
        _mpSetLyricsMode(false);
        _mpSetSideMode('queue');
        _mpSetExpanded(true);
      }else if((e.key==='s'||e.key==='S') && _mpExpanded){
        _mpSideCollapsed=false;
        _mpSetLyricsMode(false);
        _mpSetSideMode('song');
        _mpSetExpanded(true);
      }
    });
    _mpSetSideMode(_mpSideMode);
    _mpSetLyricsMode(_mpLyricsOpen);
    const handleFullscreenChange=()=>{
      const fs=document.fullscreenElement||document.webkitFullscreenElement;
      if(!fs&&_mpExpanded) _mpRestoreReturnUrl();
    };
    document.addEventListener('fullscreenchange',handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange',handleFullscreenChange);
    _mpRenderQueue();
    _mpSyncModeUI();
    _mpSetPitchUi(_mpPitchSemi);
  }

  function _mpPlayIdx(idx,autoplay){
    _mpBind();
    if(!_mpSongs.length) return;
    if(idx<0) idx=_mpSongs.length-1;
    if(idx>=_mpSongs.length) idx=0;
    _mpIdx=idx;
    const s=_mpSongs[idx];
    if(!s) return;
    if(_mpShuffle)_mpShufflePlayed.add(s.id);
    if(_mpCurrentSong?.id===s.id&&_mpAudio.getAttribute('src')){
      if(_mpAudio.ended)_mpAudio.currentTime=0;
      _mpRenderQueue();
      if(autoplay)void _mpRequestPlay('resume-song');
      return;
    }
    _mpLoadAndPlaySong(s,autoplay);
  }

  // 加载并播放指定歌曲到播放器。不修改 _mpSongs / _mpIdx（由调用方决定）。
  let _mpPendingSongUi=null;
  function _mpLoadAndPlaySong(s,autoplay){
    if(!s) return;
    _mpPlaybackController?.prepareTrack('track-change');
    _mpCurrentSong=s;
    _mpPlayRequestId++;
    if(!_mpPitchGraph){
      _mpPitchGraphFailed=false;
      _mpPitchGraphPromise=null;
    }
    const nextAudioSrc=_mpPrepareAudioSrc(resolveMediaUrl(s.mp3));
    _mpAudio.src=nextAudioSrc;
    _mpApplySongPitchSettings(s,false);
    _mpUpdateMediaMetadata(s);
    // Continue on the same media element inside the ended event, before any
    // home/cover/queue rendering. No timers, animation frames or fetches gate play.
    if(autoplay) void _mpRequestPlay('load-song');
    else _mpAudio.load(); // Paused restores still need metadata to restore position.
    setSongState(s.id,{playedAt:Date.now(),lastKey:getSongState(s.id).lastKey||s.origKey||'C'});
    _mpPendingSongUi=s;
    _mpSavePlayback(true);
    _mpFlushSongUi();
  }
  function _mpFlushSongUi(){
    if(document.hidden||!_mpPendingSongUi) return;
    const song=_mpPendingSongUi;
    _mpPendingSongUi=null;
    if(song===_mpCurrentSong) _mpRenderLoadedSong(song);
  }
  function _mpRenderLoadedSong(s){
    renderHomePanels();
    const mini=$('ml-miniplayer');
    if(mini) mini.classList.add('has-mp3');
    const nowbar=$('ml-nowbar');
    if(nowbar) nowbar.classList.add('is-visible');
    $('ml-mp-title').textContent=s.title||'';
    $('ml-mp-artist').textContent=s.artist||'';
    const xt=$('ml-player-title'); if(xt) xt.textContent=s.title||'';
    const xa=$('ml-player-artist'); if(xa) xa.textContent=s.artist||'';
    const dt=$('ml-player-dock-title'); if(dt) dt.textContent=s.title||'';
    const da=$('ml-player-dock-artist'); if(da) da.textContent=s.artist||'';
    const nt=$('ml-nowbar-title'); if(nt) nt.textContent=s.title||'';
    const na=$('ml-nowbar-artist'); if(na) na.textContent=s.artist||s.source||'诗歌';
    if(typeof _mpSyncPlayerKeyBadge==='function') _mpSyncPlayerKeyBadge(s);
    else{ const xk=$('ml-player-key'); if(xk) xk.textContent='调: '+(s.origKey||'—'); }
    const xb=$('ml-player-bpm'); if(xb) xb.textContent='速度: '+(s.bpm||'—');
    const xnt=$('ml-player-now-title'); if(xnt) xnt.textContent=s.title||'正在播放';
    const xns=$('ml-player-now-sub'); if(xns) xns.textContent=s.artist||s.source||'诗歌';
    _mpSetCover(s.cover||'');
    _mpApplyPlayerAccent(s);
    $('ml-mp-cur').textContent=_mpFmt(_mpAudio.currentTime||0);
    $('ml-mp-dur').textContent=_mpFmt(_mpAudio.duration||0);
    $('ml-mp-fill').style.width=_mpAudio.duration?((_mpAudio.currentTime/_mpAudio.duration)*100)+'%':'0%';
    const current=_mpFmt(_mpAudio.currentTime||0),duration=_mpFmt(_mpAudio.duration||0);
    const fill=_mpAudio.duration?((_mpAudio.currentTime/_mpAudio.duration)*100)+'%':'0%';
    for(const id of ['ml-player-cur','ml-nowbar-cur']){const el=$(id);if(el)el.textContent=current;}
    for(const id of ['ml-player-dur','ml-nowbar-dur']){const el=$(id);if(el)el.textContent=duration;}
    for(const id of ['ml-player-fill','ml-nowbar-fill']){const el=$(id);if(el)el.style.width=fill;}
    _mpLrc=[]; _mpLrcIdx=-1; _mpLrcTimed=false;
    _mpUseFallbackLyrics(s);
    _mpRenderQueue();
    if(s.lrc){
      fetch(resolveMediaUrl(s.lrc)).then(r=>{
        if(!r.ok) throw new Error('LRC '+r.status);
        return r.text();
      }).then(text=>{
        if(_mpCurrentSong?.id!==s.id)return;
        const parsed=_mpParseLrc(text,s);
        if(parsed.length){
          _mpLrc=parsed;
          _mpLrcTimed=true;
          _mpLrcIdx=-1;
          _mpRenderLrc();
          if(_mpAudio) _mpSyncLrc(_mpAudio.currentTime||0);
        }else{
          _mpUseFallbackLyrics(s);
        }
      }).catch(()=>{if(_mpCurrentSong?.id===s.id)_mpUseFallbackLyrics(s);});
    }
  }

  function destroyAP(){}

  function stopMetronome(){
    _metroRunning=false;
    if(_metroTimer){clearInterval(_metroTimer);_metroTimer=null;}
    const btn=_metroOwner?.querySelector('.ml-met-toggle');
    if(btn){btn.textContent='开始';btn.classList.add('off');btn.setAttribute('aria-pressed','false');}
    _metroOwner=null;
  }

  function startMetronome(bpm,owner){
    stopMetronome();
    _metroOwner=owner;
    const hint=owner?.querySelector('.ml-met-hint');
    if(hint){
      if(!hint.dataset.readyText) hint.dataset.readyText=hint.textContent;
      hint.textContent=hint.dataset.readyText;
    }
    function audioUnavailable(){
      if(_metroOwner!==owner) return;
      stopMetronome();
      if(hint) hint.textContent='暂时无法播放节拍，请检查浏览器声音权限后再点开始。';
      showToast('节拍器声音未开启，请检查浏览器声音权限');
    }
    try{
      if(!_audioCtx){
        const AC=window.AudioContext||window.webkitAudioContext;
        if(!AC){audioUnavailable();return;}
        _audioCtx=new AC();
      }
      if(_audioCtx.state==='suspended'){
        _audioCtx.resume().catch(audioUnavailable);
      }
    }catch(_){audioUnavailable();return;}
    _metroBpm=Math.max(30,Math.min(240,parseInt(bpm||72,10)||72));
    const bpmNum=owner?.querySelector('.ml-met-bpm-num');
    let beat=0;
    function tick(){
      if(!owner?.isConnected){stopMetronome();return;}
      if(_audioCtx&&_metroVolPct()>0){
        const o=_audioCtx.createOscillator(),g=_audioCtx.createGain();
        o.type='sine'; o.frequency.value=beat%4===0?1200:900;
        g.gain.value=0.0001;
        o.connect(g); g.connect(_audioCtx.destination);
        const now=_audioCtx.currentTime;
        g.gain.exponentialRampToValueAtTime(Math.max(0.001,0.30*(_metroVolPct()/100)), now+0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now+0.08);
        o.start(now); o.stop(now+0.09);
      }
      if(bpmNum){bpmNum.style.opacity='.45';requestAnimationFrame(()=>{bpmNum.style.opacity='';});}
      beat++;
    }
    tick();
    _metroRunning=true;
    _metroTimer=setInterval(tick,60000/_metroBpm);
    const btn=owner?.querySelector('.ml-met-toggle');
    if(btn){btn.textContent='停止';btn.classList.remove('off');btn.setAttribute('aria-pressed','true');}
  }

  const METRO_VOL_KEY='cecp-metro-vol';
  function _metroVolPct(){
    try{
      const v=parseInt(localStorage.getItem(METRO_VOL_KEY),10);
      if(isFinite(v)&&v>=0&&v<=200) return v;
    }catch(_){}
    return 100;
  }
  function _metroSetVolPct(v){
    try{localStorage.setItem(METRO_VOL_KEY,String(Math.max(0,Math.min(200,Math.round(v)))));}catch(_){}
  }
  function createMetronome(defaultBpm){
    const initialBpm=Math.max(30,Math.min(240,parseInt(defaultBpm,10)||72));
    const wrap=document.createElement('div');wrap.className='ml-met';
    const top=document.createElement('div');top.className='ml-met-top';
    const leftDiv=document.createElement('div');
    const titleEl=document.createElement('div');titleEl.className='ml-met-title';titleEl.textContent='节拍器';
    const subEl=document.createElement('div');subEl.className='ml-met-sub';subEl.textContent='跟随这首歌的节奏，也可以手动调整';
    leftDiv.appendChild(titleEl);leftDiv.appendChild(subEl);
    const toggle=document.createElement('button');
    toggle.className='ml-met-toggle off';toggle.type='button';toggle.textContent='开始';
    toggle.setAttribute('aria-pressed','false');
    top.appendChild(leftDiv);top.appendChild(toggle);
    const body=document.createElement('div');body.className='ml-met-body';
    const bpmEl=document.createElement('div');bpmEl.className='ml-met-bpm';
    const bpmNum=document.createElement('span');bpmNum.className='ml-met-bpm-num';bpmNum.textContent=String(initialBpm);
    const bpmSmall=document.createElement('small');bpmSmall.textContent=' 速度';
    bpmEl.appendChild(bpmNum);bpmEl.appendChild(bpmSmall);
    const minusBtn=document.createElement('button');minusBtn.className='ml-met-btn';minusBtn.type='button';minusBtn.textContent='−';
    const plusBtn=document.createElement('button');plusBtn.className='ml-met-btn';plusBtn.type='button';plusBtn.textContent='+';
    minusBtn.setAttribute('aria-label','速度减一');plusBtn.setAttribute('aria-label','速度加一');
    const resetBtn=document.createElement('button');resetBtn.className='ml-met-btn';resetBtn.type='button';resetBtn.title='重置';
    resetBtn.setAttribute('aria-label','重置节拍器速度');
    resetBtn.innerHTML=icon('rotateCcw',15);
    const range=document.createElement('input');
    range.className='ml-met-range';range.type='range';
    range.min='30';range.max='240';range.step='1';range.value=String(initialBpm);
    range.setAttribute('aria-label','节拍器速度');
    const hint=document.createElement('div');hint.className='ml-met-hint';
    hint.setAttribute('role','status');
    hint.textContent='点开始即可打拍。滑杆可细调，± 可快速调节。';
    body.appendChild(bpmEl);body.appendChild(minusBtn);body.appendChild(plusBtn);body.appendChild(resetBtn);
    body.appendChild(range);
    const volRow=document.createElement('div');volRow.className='ml-met-volrow';
    const volIcon=document.createElement('span');volIcon.className='ml-met-vol-icon';volIcon.textContent='\u{1F50A}';
    const volRange=document.createElement('input');
    volRange.className='ml-met-vol-range';volRange.type='range';
    volRange.min='0';volRange.max='200';volRange.step='5';volRange.value=String(_metroVolPct());
    volRange.setAttribute('aria-label','节拍器音量');
    const volVal=document.createElement('span');volVal.className='ml-met-vol-val';volVal.textContent=_metroVolPct()+'%';
    volRange.oninput=()=>{
      _metroSetVolPct(parseInt(volRange.value,10)||0);
      volVal.textContent=_metroVolPct()+'%';
      volIcon.textContent=_metroVolPct()===0?'\u{1F507}':'\u{1F50A}';
    };
    volRow.appendChild(volIcon);volRow.appendChild(volRange);volRow.appendChild(volVal);
    body.appendChild(volRow);
    body.appendChild(hint);
    wrap.appendChild(top);wrap.appendChild(body);
    const getBpm=()=>Math.max(30,Math.min(240,parseInt(range.value,10)||72));
    const isRunning=()=>_metroRunning&&_metroOwner===wrap;
    const updateDisplay=()=>{
      bpmNum.textContent=String(getBpm());range.value=String(getBpm());
      minusBtn.disabled=getBpm()===30;plusBtn.disabled=getBpm()===240;
      range.setAttribute('aria-valuetext',getBpm()+' BPM');
    };
    const updateTempo=()=>{updateDisplay();if(isRunning())startMetronome(getBpm(),wrap);};
    minusBtn.onclick=()=>{range.value=String(getBpm()-1);updateTempo();};
    plusBtn.onclick=()=>{range.value=String(getBpm()+1);updateTempo();};
    resetBtn.onclick=()=>{range.value=String(initialBpm);updateTempo();};
    range.oninput=updateTempo;
    toggle.onclick=()=>{if(isRunning()){stopMetronome();}else{startMetronome(getBpm(),wrap);}};
    updateDisplay();
    return wrap;
  }

  function attachSwipeBack(){
    const panel=detail;
    const overlay=$('ml-detail-overlay');
    let sx=0,sy=0,dx=0,dragging=false,started=false,t0=0;
    /* 内容区里只认「从屏幕左缘起手」的返回手势。
       以前只要页面在顶部，手指落在任何地方(包括整块谱面)横向拖 10px 就把整首歌划走 ——
       在谱上想动一下就误触，安卓上尤其明显(iOS 那边浏览器自己的边缘手势先接管了，
       反而不容易撞上)。顶栏保持整条可拖，那里没有别的内容要抢手势。 */
    const SWIPE_EDGE=32;
    function canStart(t,x){
      if(!panel.classList.contains('open')) return false;
      const header=t.closest('#ml-detail-header');
      const body=t.closest('#ml-detail');
      if(header) return true;
      if(!body) return false;
      if(x>SWIPE_EDGE) return false;
      const scroller=t.closest('#ml-detail-body');
      if(scroller && scroller.scrollTop>0) return false;
      const dialog=t.closest('#ml-detail-dialog');
      if(dialog && dialog.scrollTop>0) return false;
      return (window.innerWidth<=900);
    }
    panel.addEventListener('touchstart',e=>{
      const t=e.touches[0];
      if(!canStart(e.target,t.clientX)) return;
      sx=t.clientX; sy=t.clientY; dx=0; dragging=false; started=true; t0=Date.now();
      panel.classList.remove('swiping');
    },{passive:true});
    panel.addEventListener('touchmove',e=>{
      if(!started) return;
      const t=e.touches[0];
      const mx=t.clientX-sx, my=t.clientY-sy;
      if(!dragging){
        if(Math.abs(mx)>10 && Math.abs(mx)>Math.abs(my) && mx>0) dragging=true;
        else if(Math.abs(my)>10) { started=false; return; }
      }
      if(!dragging) return;
      dx=Math.max(0,mx);
      panel.classList.add('swiping');
      panel.style.transform=`translateX(${dx}px)`;
      if(overlay) overlay.style.opacity=String(Math.max(0,1-dx/(window.innerWidth*0.9)));
      e.preventDefault();
    },{passive:false});
    function end(){
      if(!started) return;
      started=false;
      if(!dragging){
        panel.style.transform='';
        if(overlay) overlay.style.opacity='';
        return;
      }
      /* 原来只看拖了多远。快速短甩(比如只走了 100px 但很快)会被判成「没到位」弹回去，
         手感上像 app 没听懂 —— 明明是个毫不含糊的关闭动作。
         这里补一条速度通路：距离阈值原样保留，只是多一种也算数的情况，
         所以以前能关掉的现在一样能关，不会更难关。
         0.11 px/ms 约等于「一次干脆的轻甩」，比正常拖动快得多，不会误判。 */
      const _dt=Date.now()-t0;
      const _flick=_dt>0 && (dx/_dt)>0.11 && dx>24;
      if(dx>Math.min(140,window.innerWidth*0.28) || _flick){
        panel.style.transition='transform .22s ease, opacity .22s ease';
        panel.style.transform=`translateX(${window.innerWidth}px)`;
        if(overlay) overlay.style.opacity='0';
        setTimeout(()=>{
          panel.style.transition='';
          closeDetail();
        },220);
      }else{
        /* 没到阈值就回弹。定时曲线收尾太「硬」，换成这个 app 已有的抽屉曲线、
           时长放到 320ms —— 回弹是被打断的动作，要比出场更软一点才不像被弹开。 */
        panel.style.transition='transform .32s cubic-bezier(.32,.72,0,1), opacity .32s cubic-bezier(.32,.72,0,1)';
        panel.style.transform='';
        if(overlay) overlay.style.opacity='';
        setTimeout(()=>{panel.style.transition='';panel.classList.remove('swiping');},320);
      }
      dragging=false; dx=0;
    }
    panel.addEventListener('touchend',end,{passive:true});
    panel.addEventListener('touchcancel',end,{passive:true});

    window.addEventListener('popstate',()=>{
      if(_mpExpanded) return;
      if(panel.classList.contains('open')) closeDetail(true);
    });
    window.addEventListener('popstate',()=>{
      if(_mpExpanded&&(!history.state||!history.state.__mlPlayerView)){
        _mpCloseExpandedFromHistory();
      }
    });
  }

  /* ── GSAP 动效(增强;gsap 未加载或系统偏好"减少动态效果"时零影响) ── */
  function fxReady(){
    try{
      return !!window.gsap && !(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }catch(_){return false;}
  }
  function fxDetailEnter(){
    if(!fxReady())return;
    const heading=detail.querySelector('.ml-practice-heading');
    if(heading)window.gsap.fromTo(heading,{opacity:0,y:5},{opacity:1,y:0,duration:.16,ease:'power2.out',clearProps:'opacity,transform',overwrite:'auto'});
  }
  function fxAttachPressFeedback(){
    /* Compositor-first tactile feedback via pointerdown/up class + CSS `scale`:
       immediate visual response without blocking clicks or mutating inline transitions. */
    const SELECTOR=[
      '.ml-practice-chip','.ml-detail-action','#ml-back','.ml-practice-player-entry',
      '.sw-kb','.sw-tog','.sw-ico-btn','.sw-ink-mini',
      '.ml-view-mode button','.ml-staff-button',
      '.ml-fp-chip','.ml-filter-chip','#ml-filter-open','#ml-filter-search-clear',
      '.ml-side-link','.ml-nav-icon-btn','.ml-weather-pill','#ml-bottom-nav .ml-bottom-link',
      '.ml-wp-action','.ml-shelf-more','.ml-card-play',
      '.ml-met-toggle','.ml-met-btn','.ml-met-pop-x',
      '.ml-tools-button','.ml-tools-icon-button','.ml-tools-example','.ml-tools-card',
      '.ml-song-card','.ml-wp-card','.ml-compact-row','.ml-category-card'
    ].join(',');
    root.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'&&e.button!==0)return;
      const t=e.target&&e.target.closest?e.target.closest(SELECTOR):null;
      if(!t||t.disabled||t.getAttribute('aria-disabled')==='true')return;
      clearTimeout(t._mlPressTimer);
      clearTimeout(t._mlPressSafety);
      const downAt=performance.now();
      t.classList.add('ml-pressing');
      let settled=false;
      const cleanup=(immediate)=>{
        if(settled)return;
        settled=true;
        t.removeEventListener('pointerup',onUp);
        t.removeEventListener('pointercancel',onCancel);
        t.removeEventListener('pointerleave',onCancel);
        clearTimeout(t._mlPressSafety);
        const holdMs=immediate?0:Math.max(0,75-(performance.now()-downAt));
        if(holdMs<=4){
          t.classList.remove('ml-pressing');
        }else{
          t._mlPressTimer=setTimeout(()=>t.classList.remove('ml-pressing'),holdMs);
        }
      };
      const onUp=()=>cleanup(false);
      const onCancel=()=>cleanup(true);
      t.addEventListener('pointerup',onUp,{passive:true});
      t.addEventListener('pointercancel',onCancel,{passive:true});
      t.addEventListener('pointerleave',onCancel,{passive:true});
      t._mlPressSafety=setTimeout(()=>cleanup(true),650);
    },{passive:true});
  }

  function openDetail(s,opts={}){
    destroyAP();
    stopMetronome();
    syncHaloTheme();
    if(!detail.classList.contains('open')){
      _detailReturnScroll=mlScroller().scrollTop||0;
    }
    _activeDetailSongId=s.id||'';
    _detailReturnPlayer=!!opts.fromPlayer;
    const backLabel=_detailReturnPlayer?'返回播放':'返回歌库';
    $('ml-back').querySelector('span').textContent=backLabel;
    $('ml-back').setAttribute('aria-label',backLabel);
    setSongState(s.id,{openedAt:Date.now()});
    updateDetailStateButtons(s);

    _mpBind();
    // Browsing a score does not replace the selected audio, queue, or playback settings.
    // Only prepare this song when the player has no selected track yet.
    if(!(_mpCurrentSong&&hasSongAudio(_mpCurrentSong))&&hasSongAudio(s)){
      _mpIdx=_mpAddToQueue(s,true);
      _mpLoadAndPlaySong(s,false);
    }
    const fromUrl=!!opts.fromUrl;
    if(!fromUrl){
      try{
        const nextState=Object.assign({},history.state||{},{__mlDetail:true,__mlSongId:s.id});
        delete nextState.__mlPlayerView;
        history.pushState(nextState, '', buildSongUrl(s.id));
        _detailStatePushed=true;
      }catch(err){}
    }else{
      _detailStatePushed=false;
      setSongUrl(s.id, true);
    }
    $('ml-detail-title').textContent=s.title||'';
    const body=$('ml-detail-body');
    body.innerHTML='';

    const songState=getSongState(s.id);
    const hasRenderedScore=hasRenderableScore(s);
    projSetButtonAvailable(hasRenderedScore); // 投影按钮: 只有结构化谱可投影
    const scoreImages=normalizeScoreImages(s);
    const hasImageScore=scoreImages.length>0;
    let curKey=songState.lastKey||s.origKey||'C';
    _activeDetailKey=curKey;
    if(_mpPanelOpen&&_mpCurrentSong&&_mpCurrentSong.id===s.id)_mpSetPitchUi(_mpPitchSemi,_mpPitchMode);
    let preferFlat=needFlat(parseKeyName(curKey).root,parseKeyName(curKey).suf);

    const wrap=document.createElement('div');wrap.className='sw-wrap';
    const kPill=document.createElement('span');kPill.className='sw-pill sw-kpill';kPill.textContent='1 = '+curKey;

    const coverThumb=document.createElement(s.cover?'img':'div');
    coverThumb.className='sw-cover-thumb';
    if(s.cover){coverThumb.src=s.cover;coverThumb.alt=s.title||'';}
    else{coverThumb.textContent='♪';}

    const infoDiv=document.createElement('div');infoDiv.className='sw-info';
    infoDiv.innerHTML=`<div class="sw-title">${esc(s.title||'')}</div>
      ${s.titleEn?`<div class="sw-title-en">${esc(s.titleEn)}</div>`:''}
      <div class="sw-artist">${esc(s.artist||s.displayArtist||s.source||'')}</div>
      <div class="sw-sub">${esc(s.sub||s.album||'')}</div>`;
    const pillsDiv=document.createElement('div');pillsDiv.className='sw-pills';
    pillsDiv.appendChild(kPill);
    if(s.timeSign){const p=document.createElement('span');p.className='sw-pill';p.textContent=s.timeSign;pillsDiv.appendChild(p);}
    if(s.bpm){const p=document.createElement('span');p.className='sw-pill';p.textContent='♩ = '+s.bpm;pillsDiv.appendChild(p);}
    // 词曲跟其它信息排在同一列（sub 下面、pills 上面），一行写完，尽量少占空间。
    const creditLines=songCreditLines(s);
    if(creditLines.length){
      const credits=document.createElement('div');credits.className='sw-credits';
      credits.textContent=creditLines.join('　');
      infoDiv.appendChild(credits);
    }
    infoDiv.appendChild(pillsDiv);

    const titleRow=document.createElement('div');titleRow.className='sw-title-row';
    titleRow.appendChild(coverThumb);titleRow.appendChild(infoDiv);

    const togBtn=document.createElement('button');togBtn.className='sw-tog';
    togBtn.innerHTML=icon('chevronDown',18)+' 移调';
    const hd=document.createElement('div');hd.className='sw-hd';
    hd.appendChild(titleRow);hd.appendChild(togBtn);wrap.appendChild(hd);
    const playerEntry=document.createElement('button');
    playerEntry.type='button';playerEntry.className='ml-practice-player-entry';
    playerEntry.dataset.act='player';
    playerEntry.dataset.songId=s.id;
    playerEntry.dataset.songTitle=s.title||'';
    playerEntry.dataset.songAudio=String(hasSongAudio(s));
    playerEntry.setAttribute('aria-label','打开音频播放器');
    playerEntry.innerHTML=icon('play',17)+'<span>播放器</span>';
    playerEntry.disabled=!hasSongAudio(s);
    playerEntry.addEventListener('click',()=>{
      if(playerEntry.dataset.playSong){
        playSongNow(s);
        return;
      }
      _mpSetLyricsMode(true);
      _mpSetExpanded(true);
    });
    hd.appendChild(playerEntry);

    // ── 练习工具：歌谱移调 / 音频变调 / 节拍器 ──
    const practiceRow=document.createElement('div');
    practiceRow.className='ml-practice-row';
    practiceRow.innerHTML=`
      <button type="button" class="ml-practice-chip" data-act="key" ${hasRenderedScore?'':'disabled'} aria-label="移调面板">
        ${icon('arrowLeftRight',15)}<span>移调</span>
      </button>
      <button type="button" class="ml-practice-chip" data-act="tempo" ${hasSongAudio(s)?'':'disabled'} aria-label="音频变调与变速">
        ${icon('settings',15)}
        <span>音频变调</span>
      </button>
      <button type="button" class="ml-practice-chip" data-act="metro" aria-label="节拍器">
        ${icon('timerReset',15)}<span>节拍器</span>
      </button>
      ${ML_EMBED?'':`<button type="button" class="ml-practice-chip" data-act="tools" aria-label="打开工具箱" aria-haspopup="dialog">
        ${icon('tools',15)}<span data-i18n="nav.tools">工具箱</span>
      </button>`}`;
    function syncKeyChip(){
      const chip=practiceRow.querySelector('[data-act="key"]');
      if(!chip) return;
      const expanded=panel.classList.contains('ml-structured-only')
        ?panel.classList.contains('show-key-controls')
        :togBtn.classList.contains('on');
      chip.classList.toggle('is-on',expanded);
      chip.classList.toggle('is-shifted',hasRenderedScore&&curKey!==(s.origKey||'C'));
      chip.setAttribute('aria-expanded',String(expanded));
    }
    practiceRow.querySelector('[data-act="tools"]')?.addEventListener('click',e=>{
      _toolsController?.open(e.currentTarget);
    });
    practiceRow.querySelector('[data-act="key"]')?.addEventListener('click',()=>{
      togBtn.click();
      syncKeyChip();
    });
    practiceRow.querySelector('[data-act="tempo"]')?.addEventListener('click',()=>{
      if(!_mpCurrentSong||!hasSongAudio(_mpCurrentSong)) return;
      _mpBind();
      _mpSetPanelOpen(true);
    });
    /* 节拍器 chip：开合弹窗。用 querySelector 现取而不是闭包捕获，
       因为弹窗是在本函数后面才建的（跟原来取 .ml-met 的写法一致）。 */
    function syncMetroChip(){
      const chip=practiceRow.querySelector('[data-act="metro"]');
      const pop=body.querySelector('.ml-met-pop');
      if(chip) chip.classList.toggle('is-on',!!(pop&&!pop.hidden));
    }
    practiceRow.querySelector('[data-act="metro"]')?.addEventListener('click',()=>{
      const pop=body.querySelector('.ml-met-pop');
      if(!pop) return;
      const willOpen=pop.hidden;
      if(willOpen) _mpSetPanelOpen(false);   // 变速面板与节拍器不叠着弹
      pop.hidden=!willOpen;
      syncMetroChip();
    });
    wrap.appendChild(practiceRow);

    // 分享与文件入口集中放在歌谱上方，和练习工具共用对齐线。
    const shareRow=document.createElement('div');
    shareRow.className='ml-practice-row ml-share-row';
    wrap.appendChild(shareRow);

    const kg=document.createElement('div');kg.className='sw-kg';
    const capoEl=document.createElement('div');
    capoEl.className='sw-capo plain';
    capoEl.innerHTML=`<div style="font-size:15px;flex-shrink:0">🎸</div>
      <div style="flex:1"><div class="sw-capo-t"></div><div class="sw-capo-s"></div></div>
      <div class="sw-capo-n"></div>`;
    const lbDiv=document.createElement('div');lbDiv.className='sw-lb sw-lb-zoomable';

    const ksDiv=document.createElement('div');ksDiv.className='sw-ks';
    const slabel=document.createElement('div');slabel.className='sw-slabel';slabel.textContent='目标调';
    const quickKeys=document.createElement('div');quickKeys.className='sw-kg sw-key-actions';
    ksDiv.appendChild(slabel);ksDiv.appendChild(quickKeys);ksDiv.appendChild(kg);
    const keyDrawer=document.createElement('div');keyDrawer.className='sw-key-drawer';
    const keyDrawerInner=document.createElement('div');keyDrawerInner.className='sw-key-drawer-inner';
    keyDrawerInner.appendChild(ksDiv);keyDrawerInner.appendChild(capoEl);
    keyDrawer.appendChild(keyDrawerInner);
    const panelInner=document.createElement('div');panelInner.className='sw-panel-inner';
    panelInner.appendChild(keyDrawer);panelInner.appendChild(lbDiv);
    const panel=document.createElement('div');panel.className='sw-panel';panel.appendChild(panelInner);wrap.appendChild(panel);
    // 没有原图时直接显示交互谱；带原图但已移调时也保持打开，折叠仅收起调性键盘。
    if(hasRenderedScore&&(!hasImageScore||curKey!==(s.origKey||'C'))){
      panel.classList.add('open','ml-structured-only');
      try{keyDrawer.inert=true;}catch(_){}
      keyDrawer.setAttribute('aria-hidden','true');
    }
    syncKeyChip();

    const canStaff=window.CECP_MUSICLIB_CONFIG?.canStaff!==false && Array.isArray(s.sections) && s.sections.some(section=>Array.isArray(section.lines)&&section.lines.length);
    let staffOn=false,staffController=null,staffToken=0,staffDisposed=false,staffRenderPending=null;
    let staffBar,staffPanel,staffSimple,staffButton,staffLayoutBtn,staffWarnBtn;
    /* 坏小节角标：**默认关**。它是修谱用的提示，不是给唱的人看的。
       选择记在 localStorage，跨歌跨会话保留。 */
    const STAFF_WARN_KEY='cecp:musiclib:staff-warn:v1';
    let staffWarnOn=false;
    try{staffWarnOn=localStorage.getItem(STAFF_WARN_KEY)==='1';}catch(_){}
    const STAFF_LAYOUT_KEY='cecp:musiclib:staff-layout:v1';
    let staffLayout='condensed';
    try{if(localStorage.getItem(STAFF_LAYOUT_KEY)==='open')staffLayout='open';}catch(_){}

    function syncStaffLayoutBtn(){
      if(!staffLayoutBtn)return;
      let isMp=false;
      try{isMp=!!(staffController&&staffController.isMultiPart&&staffController.isMultiPart());}catch(_){}
      staffLayoutBtn.hidden=!(staffOn&&isMp);
      staffLayoutBtn.textContent=staffLayout==='condensed'?'合谱（司琴）':'分谱（声部）';
      staffLayoutBtn.setAttribute('aria-pressed',String(staffLayout==='open'));
    }
    function syncStaffWarnBtn(){
      if(!staffWarnBtn)return;
      let n=0;
      try{n=(staffController&&staffController.warnCount&&staffController.warnCount())||0;}catch(_){}
      staffWarnBtn.hidden=!(staffOn&&n>0);
      staffWarnBtn.textContent='校对 '+n;
      staffWarnBtn.setAttribute('aria-pressed',String(staffWarnOn));
    }
    function syncStaffVisibility(){
      const pageHost=lbDiv.closest('.sw-pages-host')||lbDiv.closest('.sw-page');
      (pageHost||lbDiv).hidden=staffOn;
      if(staffPanel)staffPanel.hidden=!staffOn;
      if(staffSimple)staffSimple.setAttribute('aria-pressed',String(!staffOn));
      if(staffButton)staffButton.setAttribute('aria-pressed',String(staffOn));
      syncStaffLayoutBtn();
      syncStaffWarnBtn();
    }
    function restoreSimple(){
      staffOn=false;staffToken++;staffController?.cancel();syncStaffVisibility();scheduleFitRows();
    }
    function renderStaff(){
      staffRenderPending=renderStaffNow();
      return staffRenderPending;
    }
    async function renderStaffNow(){
      if(!canStaff||!staffOn||staffDisposed)return;
      const token=++staffToken;
      try{
        const view=await loadStaffView();
        if(token!==staffToken||staffDisposed||!staffOn)return;
        if(!staffController)staffController=view.create(staffPanel,{base:staffAssetBase,logoSrc:LOGO_SRC,onError:()=>restoreSimple()});
        /* preferFlat 必须传：五线谱和弦要与简谱逐字一致，而简谱用的就是它（renderScore 里 useFlat=preferFlat） */
        await staffController.render(s,curKey,{chordFlat:preferFlat,layout:staffLayout});
        try{staffController.setWarnings(staffWarnOn);}catch(_){}
        if(token===staffToken&&!staffDisposed)syncStaffVisibility();
      }catch(error){if(token===staffToken&&!staffDisposed){restoreSimple();console.warn('Staff view unavailable',error);}}
    }
    if(canStaff){
      staffBar=document.createElement('div');staffBar.className='ml-staff-bar';
      staffSimple=document.createElement('button');staffSimple.className='ml-staff-button';staffSimple.type='button';staffSimple.textContent='简谱';
      staffButton=document.createElement('button');staffButton.className='ml-staff-button';staffButton.type='button';staffButton.textContent='五线谱';
      staffLayoutBtn=document.createElement('button');
      staffLayoutBtn.className='ml-staff-button ml-staff-layout-toggle';
      staffLayoutBtn.type='button';staffLayoutBtn.hidden=true;
      staffLayoutBtn.title='切换司琴合谱（SA+TB 大谱表）或声部分谱显示';
      staffPanel=document.createElement('div');
      /* sw-lb-zoomable 是白拿的全屏放大：CECP-SCORE-ZOOM 是文档级点击监听 + innerHTML 克隆，
         SVG 克隆没问题。窄屏上版面 1100px 缩到 ~390px 面板（0.35 倍），不给放大看不清。
         ⚠️ 这条类名原本在隔离契约的禁用清单里（怕被放大器误伤），现改为**显式启用**，
         见 STAFF_MODE_MEMORY.md §4 的 2026-09-10 决策。 */
      staffPanel.className='ml-staff-panel sw-lb-zoomable';staffPanel.hidden=true;
      /* 校对开关：只在五线谱模式、且这首歌确实有拍数对不上的小节时才出现。
         没问题的歌不显示 —— 免得一个永远点不出东西的按钮占位置。 */
      staffWarnBtn=document.createElement('button');
      staffWarnBtn.className='ml-staff-button ml-staff-warn-toggle';
      staffWarnBtn.type='button';staffWarnBtn.hidden=true;
      staffWarnBtn.title='标出拍数与拍号对不上的小节（修谱用）';
      staffBar.append(staffSimple,staffButton,staffLayoutBtn,staffWarnBtn);panel.append(staffBar,staffPanel);
      staffSimple.addEventListener('click',restoreSimple);
      staffButton.addEventListener('click',()=>{staffOn=true;syncStaffVisibility();renderStaff();});
      staffLayoutBtn.addEventListener('click',()=>{
        staffLayout=(staffLayout==='condensed')?'open':'condensed';
        try{localStorage.setItem(STAFF_LAYOUT_KEY,staffLayout);}catch(_){}
        syncStaffLayoutBtn();
        renderStaff();
      });
      staffWarnBtn.addEventListener('click',()=>{
        staffWarnOn=!staffWarnOn;
        try{localStorage.setItem(STAFF_WARN_KEY,staffWarnOn?'1':'0');}catch(_){}
        try{staffController&&staffController.setWarnings(staffWarnOn);}catch(_){}
        syncStaffWarnBtn();
      });
      syncStaffVisibility();
    }

    const scoreModeShell=document.createElement('section');
    scoreModeShell.className='ml-score-stack';
    const imagePanel=document.createElement('div');
    imagePanel.className='ml-score-image-panel';
    const emptyPanel=document.createElement('div');
    emptyPanel.className='ml-score-empty';
    emptyPanel.textContent='这首歌暂时没有可显示的歌谱。';
    wrap.hidden=!hasRenderedScore;

    /* ── 显示模式:简谱 / 歌词 / 并排(纯附加,默认 = 现状) ── */
    const VIEW_MODE_KEY='cecp:musiclib:view-mode:v1';
    const lyricsPanel=document.createElement('div');
    lyricsPanel.className='ml-lyrics-panel';
    let lyricsLineCount=0;
    for(const section of buildLyricSections(s)){
      const secEl=document.createElement('section');secEl.className='ml-lyrics-sec';
      const title=document.createElement('h3');title.className='ml-lyrics-sec-name';title.textContent=section.name;secEl.appendChild(title);
      for(const text of section.lines){
        const line=document.createElement('p');line.className='ml-lyrics-line';line.textContent=text;secEl.appendChild(line);lyricsLineCount++;
      }
      lyricsPanel.appendChild(secEl);
    }
    const scoreMain=document.createElement('div');
    scoreMain.className='ml-score-main';
    scoreMain.appendChild(wrap);
    scoreMain.appendChild(lyricsPanel);
    const practiceHeading=document.createElement('header');
    practiceHeading.className='ml-practice-heading';
    practiceHeading.appendChild(hd);
    scoreModeShell.appendChild(practiceHeading);
    const practiceControls=document.createElement('div');
    practiceControls.className='ml-practice-controls';
    scoreModeShell.appendChild(practiceControls);
    const canSwitchView=hasRenderedScore&&lyricsLineCount>0;
    const modeBar=document.createElement('div');
    modeBar.className='ml-view-mode';
    modeBar.setAttribute('role','group');
    modeBar.setAttribute('aria-label','歌谱显示方式');
    const modeBtns={};
    function applyViewMode(mode,persist){
      const m=(mode==='lyrics'||mode==='side')?mode:'score';
      scoreModeShell.classList.toggle('mode-lyrics',m==='lyrics');
      scoreModeShell.classList.toggle('mode-side',m==='side');
      Object.keys(modeBtns).forEach(k=>{
        modeBtns[k].classList.toggle('on',k===m);
        modeBtns[k].setAttribute('aria-pressed',String(k===m));
      });
      if(m==='side'&&hasRenderedScore&&!panel.classList.contains('open')){
        panel.classList.add('open','ml-structured-only');
        try{keyDrawer.inert=true;}catch(_){}
        keyDrawer.setAttribute('aria-hidden','true');
        if(!scoreBuilt){renderScore({skipFit:true});inkCtl.attach();}
        syncKeyChip();
      }
      if(persist){try{localStorage.setItem(VIEW_MODE_KEY,m);}catch(_){}}
      try{scheduleFitRows();}catch(_){}
    }
    if(canSwitchView){
      [['score','简谱'],['lyrics','歌词'],['side','并排']].forEach(([m,label])=>{
        const b=document.createElement('button');
        b.type='button';b.textContent=label;
        b.addEventListener('click',()=>applyViewMode(m,true));
        modeBtns[m]=b;modeBar.appendChild(b);
      });
      practiceControls.appendChild(modeBar);
    }
    practiceControls.appendChild(practiceRow);
    const practiceActions=document.createElement('div');
    practiceActions.className='ml-practice-actions';
    practiceActions.appendChild(shareRow);
    scoreModeShell.appendChild(practiceActions);
    scoreModeShell.appendChild(scoreMain);
    if(hasImageScore) scoreModeShell.appendChild(imagePanel);
    if(!hasRenderedScore&&!hasImageScore) scoreModeShell.appendChild(emptyPanel);
    body.appendChild(scoreModeShell);
    if(canSwitchView){
      let storedMode='score';
      try{storedMode=localStorage.getItem(VIEW_MODE_KEY)||'score';}catch(_){}
      requestAnimationFrame(()=>applyViewMode(storedMode,false));
    }

    let fitRaf=0,scoreBuilt=false,scoreRevision=0,lastFitSignature='',isExportingScore=false;
    /* ═══════════ CECP-A4-PAGE v1 BEGIN ═══════════
       屏幕上的移调谱按一张 A4 纸呈现，**规范 = 同一页下方那张「原图谱卡片」
       `.ml-score-image-page`**（用户原话：「跟下面那个原图一样的大小的显示」）：
       ① 纸撑满所在容器的宽度(跟原图卡片一样,不留额外边距、不设 max-width)；
       ② 纸是 A4 比例(210:297)，高 = 宽×1.4142；装不下就按整张 A4 往下接、正常上下滚；
       ③ 内容按**宽度**等比缩放(scale 单参数) —— 绝不再出现 scale(x,y) 压扁，
          也**绝不因为高度装不下就再缩小**(那会把字缩到看不清,用户明确要求「得能看得见」)；
       ④ 内容不够高时把行与行的间距均匀撑开填满整页(只动行距,字号/对位一律不变)。
       ⚠️ 「纸」是 lbDiv **外面**新套的 .sw-page —— 导出(buildExportClone)和放大
          (CECP-SCORE-ZOOM)都只克隆 lbDiv 本身，故这两条路径完全不受影响。
       ⚠️ 与 [[strict-arc-fit-order]] 的顺序约束不冲突：撑开行距只加纵向 padding，
          在梁/弧布局**之后**做，不改任何行内水平坐标。 */
    const A4_RATIO=297/210;        // 1.41428…
    const PAGE_MX=12,PAGE_MY=12;   // 纸内页边距,对齐 .ml-score-image-page 的 padding:12px
                                   // (lbDiv 自己还有 8/18/16/8 的 padding,叠加后就是页边距)
    const SPREAD_MAX=0.9;          // 每个行间隙最多再撑开 0.9×平均行高(防两行歌被拉散)
    /* v2「压紧+拉宽」用的两个上限，见下面 fitRows 里的注释 */
    const STRETCH_MAX=1.6;         // 行最多拉到自然宽的 1.6 倍(再宽音符就散成一盘沙)
    const STRETCH_RATIO=0.45;      // 拉宽时的短行门槛：不到目标宽 45% 的行保持左对齐(尾句不跟着拉)
    const SHORT_MAX_SCALE=3.25;    // 短歌最大缩放倍数（相对于 2000 宽度），防止超短歌字体过大
    const ensureScorePageCss=()=>{
      if(document.getElementById('ml-a4-page-css'))return;
      const st=document.createElement('style');
      st.id='ml-a4-page-css';
      /* 必须带 #music-library 前缀:本站样式全带 ID 前缀,不带会被压过。
         纸的外观逐条对齐 .ml-score-image-page(原图卡片):同样的浅色纸、1px 描边、圆角、
         深色模式下同样保持浅色 + 阴影。纸永远是浅色 → 纸内把取色变量钉回浅色主题值，
         并把和弦强制用浅色主题的文字色(否则深色模式下共享块给的浅色字压在浅纸上看不见)。
         2026-08 和弦去掉底色/描边后，这里也只剩 color —— 与 CECP-CHORD-STYLE 保持一致。 */
      let chip='';
      for(let i=0;i<12;i++){
        const h=chordStyleHue(i);
        chip+='#music-library .sw-page .chord-chip.chord-pc'+i+'{color:hsl('+h+',90%,20%);}';
      }
      st.textContent=[
        '#music-library .sw-pages-host{position:relative;width:100%;}',
        '#music-library .sw-pages-host[hidden]{display:none !important;}',
        '#music-library .sw-page[hidden]{display:none !important;}',
        '#music-library .sw-page-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;margin:0 0 10px;border:1px solid #E9E0D8;border-radius:8px;background:rgba(247,244,238,0.92);color:#241C17;font-family:"Noto Sans SC","PingFang SC",sans-serif;font-size:12px;}',
        'html[data-resolved-theme="dark"] #music-library .sw-page-bar{background:rgba(38,33,28,0.9);border-color:rgba(255,255,255,0.12);color:#F3ECE4;}',
        '#music-library .sw-page-bar-nav{display:inline-flex;align-items:center;gap:6px;}',
        '#music-library .sw-page-bar-count{min-width:44px;text-align:center;font-weight:600;font-variant-numeric:tabular-nums;}',
        '#music-library .sw-page-bar-btn{border:1px solid #D9CFC4;background:#fff;color:#241C17;border-radius:6px;padding:3px 9px;font-size:12px;line-height:1.4;cursor:pointer;}',
        'html[data-resolved-theme="dark"] #music-library .sw-page-bar-btn{background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.18);color:#F3ECE4;}',
        '#music-library .sw-page-bar-btn[aria-pressed="true"]{background:#241C17;color:#fff;border-color:#241C17;}',
        'html[data-resolved-theme="dark"] #music-library .sw-page-bar-btn[aria-pressed="true"]{background:#E9B27B;color:#241C17;border-color:#E9B27B;}',
        '#music-library .sw-page-bar-btn:disabled{opacity:.4;cursor:default;}',
        '#music-library .sw-page-foot-pagenum{position:absolute;right:64px;top:51px;transform:translateY(-50%);font-size:24px;font-weight:500;line-height:1;color:#51483f;white-space:nowrap;}',
        '#music-library .sw-page{position:relative;box-sizing:border-box;margin:0 0 14px;overflow:hidden;',
        'background:#f7f4ee;color:#241C17;border:1px solid #E9E0D8;border-radius:8px;',
        '--text:#241C17;--text2:#6F655D;--text3:#9A8F85;--border:#E9E0D8;--accent:#C76524;--chord-ink:#934A1B;}',
        'html[data-resolved-theme="dark"] #music-library .sw-page{background:#f4efe7;',
        'box-shadow:0 12px 32px rgba(0,0,0,.24);}',
        '@media (prefers-color-scheme:dark){html:not([data-resolved-theme="light"]) #music-library .sw-page{',
        'background:#f4efe7;box-shadow:0 12px 32px rgba(0,0,0,.24);}}',
        '#music-library .sw-page>.sw-lb{background:transparent !important;position:relative;z-index:1;}',
        '#music-library .sw-page-wm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:60%;max-height:40%;object-fit:contain;opacity:0.09;pointer-events:none;z-index:0;}',
        '#music-library .sw-page-head{position:absolute;top:0;left:0;width:2000px;transform-origin:left top;pointer-events:none;z-index:1;color:#241C17;}',
        '#music-library .sw-page-head-line{position:absolute;left:50%;transform:translate(-50%,-50%);max-width:1760px;white-space:nowrap;text-align:center;line-height:1;}',
        '#music-library .sw-page-head-line.is-title{font-family:"Noto Serif SC","Songti SC",serif;font-weight:700;font-size:58px;}',
        '#music-library .sw-page-head-line.is-en{font-family:"Noto Sans SC",sans-serif;font-weight:500;font-size:30px;}',
        '#music-library .sw-page-head-line.is-artist{font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:500;font-size:27px;}',
        '#music-library .sw-page-head-line.is-sub{font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:400;font-size:24px;}',
        '#music-library .sw-page-head-left,#music-library .sw-page-head-right{position:absolute;transform:translateY(-50%);font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:500;font-size:24px;line-height:1;white-space:nowrap;}',
        '#music-library .sw-page-head-left{text-align:left;}',
        '#music-library .sw-page-head-right{text-align:right;}',
        '#music-library .sw-page-foot{position:absolute;left:0;bottom:0;width:2000px;height:112px;transform-origin:left bottom;pointer-events:none;z-index:1;color:#51483f;font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:400;}',
        '#music-library .sw-page-foot-1,#music-library .sw-page-foot-2{position:absolute;left:50%;transform:translate(-50%,-50%);white-space:nowrap;line-height:1;text-align:center;}',
        '#music-library .sw-page-foot-1{top:34px;font-size:24px;}',
        '#music-library .sw-page-foot-2{top:68px;font-size:22px;}',
        /* CECP-A4-PAGE v2：长歌压紧纵向留白(只在纸里、只在高瘦歌上加 .sw-a4-tight)。
           特异度要压得过严格模式那套 .prev-seg.p-slot .p-lyric —— 这里连 #music-library
           一起写死，(1,4,0) 稳过。
           只动留白不动字号：字号在这里改是白改，fitRows 随后会按比例缩放，改了等于没改。
           ⚠️ 规则挂在 .sw-page 下 → 导出克隆(搬到纸外面)天然不受影响，跟撑行距那条一样。 */
        '#music-library .sw-page .sw-lb.sw-a4-tight .p-lyric{line-height:1.12;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .p-lyric2,#music-library .sw-page .sw-lb.sw-a4-tight .p-lyric3,#music-library .sw-page .sw-lb.sw-a4-tight .p-lyric4,#music-library .sw-page .sw-lb.sw-a4-tight .p-lyric-extra{margin-top:0;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .p-chord{line-height:1.05;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .sw-lline{margin-bottom:4px;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .sw-lsec{margin-bottom:10px;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .sw-lsec-name{margin-bottom:4px;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .prev-row.has-volta{--volta-rail:6px;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .prev-row{margin-bottom:3px;padding-bottom:0;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .strict-label-row{height:0;margin:0;overflow:visible;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .strict-label-row:has(.sec-label-jump){height:16px;margin-bottom:2px;}',
        '#music-library .sw-page .sw-lb.sw-a4-tight .jp-plain-top,#music-library .sw-page .sw-lb.sw-a4-tight .jp-bar-top{height:8px !important;}'
      ].join('')+chip;
      document.head.appendChild(st);
    };
    let pagesHost=null,pageBarEl=null,extraPages=[],pageViewMode='scroll',pageViewIdx=0,sectionMetaCache=[];
    const createPageShell=(contentLb,isExtra)=>{
      const pg=document.createElement('div');
      pg.className='sw-page'+(isExtra?' sw-page-extra':'');
      const wm=document.createElement('img');
      wm.className='sw-page-wm';wm.src=LOGO_SRC;wm.alt='';wm.setAttribute('aria-hidden','true');
      const head=document.createElement('div');
      head.className='sw-page-head';head.setAttribute('aria-hidden','true');
      const foot=document.createElement('div');
      foot.className='sw-page-foot';foot.setAttribute('aria-hidden','true');
      foot.innerHTML='<div class="sw-page-foot-1">YuEn 制谱｜依据原版音频及歌谱整理</div><div class="sw-page-foot-2">仅供非商业使用 · 请勿转载或翻印</div>';
      pg.appendChild(wm);pg.appendChild(head);pg.appendChild(contentLb);pg.appendChild(foot);
      return pg;
    };
    const ensureScorePage=()=>{
      ensureScorePageCss();
      if(!pagesHost||!pagesHost.isConnected){
        pagesHost=document.createElement('div');
        pagesHost.className='sw-pages-host';
        panel.appendChild(pagesHost);
      }
      if(typeof staffOn!=='undefined'&&staffOn)pagesHost.hidden=true;
      let pg=lbDiv.parentElement;
      if(pg&&pg.classList&&pg.classList.contains('sw-page')){
        if(pg.parentElement!==pagesHost)pagesHost.appendChild(pg);
        return pg;
      }
      lbDiv.dataset.pageIndex='0';
      pg=createPageShell(lbDiv,false);
      pagesHost.appendChild(pg);
      return pg;
    };
    const getScorePages=()=>{
      const p0=lbDiv.parentElement&&lbDiv.parentElement.classList.contains('sw-page')?lbDiv.parentElement:null;
      return p0?[p0,...extraPages.filter(p=>p&&p.isConnected)]:[];
    };
    const getScoreLbs=()=>getScorePages().map(p=>p.querySelector('.sw-lb')).filter(Boolean);
    const syncPageViewMode=()=>{
      const pages=getScorePages();
      if(pages.length<=1){
        if(pageBarEl){pageBarEl.remove();pageBarEl=null;}
        pages.forEach(p=>{p.hidden=false;});
        pageViewIdx=0;
        return;
      }
      pageViewIdx=Math.max(0,Math.min(pages.length-1,pageViewIdx));
      pages.forEach((p,i)=>{p.hidden=(pageViewMode==='flip'&&i!==pageViewIdx);});
      if(pageBarEl&&pageBarEl._setState)pageBarEl._setState(pageViewIdx,pageViewMode);
    };
    const reassembleScoreLines=()=>{
      const allLbs=getScoreLbs();
      if(!allLbs.includes(lbDiv))allLbs.unshift(lbDiv);
      const allLines=[];
      allLbs.forEach(curLb=>{
        curLb.querySelectorAll('.sw-lline').forEach(le=>{
          const si=parseInt(le.getAttribute('data-sec-idx'),10)||0;
          const li=parseInt(le.getAttribute('data-line-idx'),10)||0;
          allLines.push({le,si,li});
        });
      });
      allLines.sort((a,b)=>(a.si-b.si)||(a.li-b.li));
      extraPages.forEach(p=>{try{p.remove();}catch(_){}});
      extraPages=[];
      while(inkPageCtls.length>1){try{inkPageCtls.pop().destroy();}catch(_){}}
      if(pageBarEl){pageBarEl.remove();pageBarEl=null;}
      const inkCvs=lbDiv.querySelector('.cecp-ink-layer');
      lbDiv.innerHTML='';
      let curSi=-1,curSec=null;
      allLines.forEach(item=>{
        if(item.si!==curSi){
          curSi=item.si;
          curSec=document.createElement('div');
          curSec.className='sw-lsec';
          const sn=document.createElement('div');
          sn.className='sw-lsec-name';
          const meta=sectionMetaCache[item.si];
          sn.textContent=meta?meta.name:'';
          if(meta&&meta.hidden)sn.style.display='none';
          curSec.appendChild(sn);
          lbDiv.appendChild(curSec);
        }
        curSec.appendChild(item.le);
      });
      if(inkCvs)lbDiv.appendChild(inkCvs);
      const p0=lbDiv.parentElement;
      if(p0&&p0.classList.contains('sw-page'))p0.hidden=false;
    };
    /* 把 slack 像素均匀分到行与行之间(用 paddingBottom,不覆盖 CSS 的 margin 规则)。
       幂等：每次先清空再重设，所以可以反复调用来逼近目标高度。 */
    const spreadScoreLines=(slack,scopeLb)=>{
      const tgt=scopeLb||lbDiv;
      const lines=tgt.querySelectorAll('.sw-lline');
      const n=lines.length;
      lines.forEach(l=>{l.style.paddingBottom='';});
      if(n<2||!(slack>1))return 0;
      let sum=0;
      lines.forEach(l=>{sum+=l.offsetHeight||0;});
      const avg=sum/n;
      if(!(avg>0))return 0;
      const gaps=n-1;
      const per=Math.min(slack/gaps,avg*SPREAD_MAX);
      if(!(per>0.5))return 0;
      for(let i=0;i<gaps;i++)lines[i].style.paddingBottom=per.toFixed(2)+'px';
      return per*gaps;
    };
    /* 把内容高度撑到 target(未缩放坐标)。
       ⚠️ 不能靠「加了多少 padding 就长多少」来预测：给「段落里最后一行」加 padding 会
          解开它与 .sw-lsec 之间的外边距合并，scrollHeight 会多涨一截(实测 4 段歌多 60px)。
          所以撑一次 → 实测 → 按差额回收一次，第二次就精确落在 target。 */
    const fillScoreHeight=(base,target,scopeLb)=>{
      const tgt=scopeLb||lbDiv;
      if(!(target-base>1))return base;
      spreadScoreLines(target-base,tgt);
      let got=tgt.scrollHeight||base;
      const over=got-target;
      if(over>0.5){
        spreadScoreLines(target-base-over,tgt);
        got=tgt.scrollHeight||base;
      }
      return got;
    };
    /* 行内附加物重排：严格模式的梁/弧、老格式的段落标记。
       行宽或行高一变(justify 拉宽、压紧留白、移调重渲染)就得重来一遍，
       ⚠️ 且必须排在 measureNaturalScore() 之后 —— 那时 lbDiv 才被撑到自然宽，
          在那之前行还被容器挤着，量到的音位坐标是压扁的([[strict-arc-fit-order]])。
       返回重排后的内容高度(弧线会给和弦加 marginBottom，行会变高)。 */
    const relayoutRowExtras=(choralTargetW,scopeLb)=>{
      const tgt=scopeLb||lbDiv;
      if(s.align==='strict'){
        tgt.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
      }else{
        tgt.querySelectorAll('.sec-label-holder').forEach(h=>{ if(h.cecpPlaceSecLabel)h.cecpPlaceSecLabel(); });
      }
      layoutStrictArcsAll(tgt);
      positionVoltaRails(tgt);
      choralLayoutExtras(tgt,choralTargetW>0?{targetWidth:choralTargetW}:undefined);
      return tgt.scrollHeight||0;
    };
    /* ═══════════ CECP-A4-PAGE v1 END ═══════════ */
    const resetScoreFit=(scopeLb)=>{
      const tgt=scopeLb||lbDiv;
      choralResetLayout(tgt);
      tgt.style.transform='';
      tgt.style.transformOrigin='';
      tgt.style.width='';
      tgt.style.marginBottom='';
      tgt.style.padding='4px 12px 12px 12px';
      tgt.style.boxSizing='border-box';
      tgt.classList.remove('sw-a4-tight','sw-a4-short-x');   // v2 压紧幂等：每次 fit 都从松的基线重新判断
      secLabelsReset(tgt);                   // 段落标记回到作者拖的原始 dx/dy(同上，防补偿量叠加)
      resetFreeSectionLabels(tgt);
      tgt.querySelectorAll('.sw-lline').forEach(l=>{l.style.paddingBottom='';});
      const pg=tgt.parentElement;
      if(pg&&pg.classList&&pg.classList.contains('sw-page')){pg.style.width='';pg.style.height='';}
      justifyScoreRowsClear(tgt);
      if(tgt.parentElement)tgt.parentElement.style.overflow='hidden';
    };
    const normalizePreviewRowHeights=(scopeLb)=>{
      const tgt=scopeLb||lbDiv;
      tgt.querySelectorAll('.prev-row').forEach(row=>{
        normalizeLyricLanes(row);
        row.style.setProperty('--row-note-height','0px');
        let maxH=0;
        row.querySelectorAll('.p-n').forEach(noteLane=>{
          maxH=Math.max(maxH,Math.ceil(noteLane.getBoundingClientRect().height||0));
        });
        if(maxH)row.style.setProperty('--row-note-height',maxH+'px');
      });
    };
    const measureNaturalScore=(scopeLb)=>{
      const tgt=scopeLb||lbDiv;
      let maxW=0;
      tgt.querySelectorAll('.sw-lrow').forEach(row=>{
        const prevDisplay=row.style.display,prevW=row.style.width;
        row.style.display='inline-flex';row.style.width='max-content';
        const rw=Math.max(row.scrollWidth,row.offsetWidth);
        if(rw>maxW)maxW=rw;
        row.style.display=prevDisplay;row.style.width=prevW;
      });
      if(!maxW)return null;
      const naturalWidth=maxW+24;
      tgt.style.width=naturalWidth+'px';
      const naturalHeight=tgt.scrollHeight;
      if(!naturalHeight)return null;
      return { width:naturalWidth,height:naturalHeight };
    };
    let _lastFitAt=0;
    let _fitAfterOpen=0;
    let panelAnimatingOpen=false;
    let observedWidth=-1;
    const prefersReducedMotion=()=>{
      try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_){return false;}
    };
    const primePendingScorePage=()=>{
      const wrapEl=panel.parentElement;
      let pageW=0;
      if(wrapEl){
        const wcs=getComputedStyle(wrapEl);
        const padL=parseFloat(wcs.paddingLeft)||0,padR=parseFloat(wcs.paddingRight)||0;
        pageW=wrapEl.clientWidth;
        panel.style.marginLeft=(-padL)+'px';panel.style.marginRight=(-padR)+'px';
        panelInner.style.marginLeft=padL+'px';panelInner.style.marginRight=padR+'px';
      }
      if(!pageW)pageW=panel.clientWidth||720;
      const pg=ensureScorePage();
      pg.style.width=pageW+'px';
      pg.style.height=(pageW*A4_RATIO)+'px';
      pg.classList.add('is-fitting');
    };
    const finishPanelOpen=()=>{
      clearTimeout(_fitAfterOpen);
      _fitAfterOpen=0;
      panelAnimatingOpen=false;
      if(!panel.classList.contains('open')||!lbDiv.isConnected)return;
      if(!scoreBuilt){renderScore({skipFit:true});inkCtl.attach();}
      if(staffOn){renderStaff();return;}
      observedWidth=panelInner.clientWidth;
      scheduleFitRows();
    };
    const scheduleFitRows=()=>{
      if(isExportingScore||!scoreBuilt||staffOn||!panel.classList.contains('open'))return;
      cancelAnimationFrame(fitRaf);
      fitRaf=requestAnimationFrame(()=>{
        fitRaf=0;
        const width=panelInner.clientWidth;
        if(!width)return;
        const signature=width+':'+scoreRevision;
        if(signature===lastFitSignature){
          lbDiv.parentElement?.classList?.remove('is-fitting');
          return;
        }
        fitRows();
        lastFitSignature=signature;
        _lastFitAt=performance.now();
      });
    };

    togBtn.addEventListener('click',()=>{
      if(panel.classList.contains('ml-structured-only')){
        const nowOpen=panel.classList.toggle('show-key-controls');
        try{keyDrawer.inert=!nowOpen;}catch(_){}
        keyDrawer.setAttribute('aria-hidden',String(!nowOpen));
        togBtn.classList.toggle('on',nowOpen);
        if(!nowOpen&&hasImageScore&&curKey===(s.origKey||'C')&&!staffOn&&!scoreModeShell.classList.contains('mode-side')){
          panelAnimatingOpen=false;
          panel.classList.remove('open','ml-structured-only','show-key-controls');
        }else if(nowOpen&&!scoreBuilt){renderScore();inkCtl.attach();}
        syncKeyChip();
        return;
      }
      const willOpen=!panel.classList.contains('open');
      clearTimeout(_fitAfterOpen);
      _fitAfterOpen=0;
      if(willOpen){
        try{keyDrawer.inert=false;}catch(_){}
        keyDrawer.setAttribute('aria-hidden','false');
        const reduced=prefersReducedMotion();
        if(!reduced&&!staffOn&&(!scoreBuilt||lastFitSignature!==panelInner.clientWidth+':'+scoreRevision)){
          primePendingScorePage();
        }
        if(!scoreBuilt){renderScore({skipFit:true});inkCtl.attach();}
        panel.classList.add('open');
        togBtn.classList.add('on');
        if(reduced){
          finishPanelOpen();
        }else{
          panelAnimatingOpen=true;
          _fitAfterOpen=setTimeout(finishPanelOpen,310);
        }
      }else{
        panelAnimatingOpen=false;
        if(curKey!==(s.origKey||'C')||staffOn||scoreModeShell.classList.contains('mode-side')){
          panel.classList.add('open','ml-structured-only');
          panel.classList.remove('show-key-controls');
          try{keyDrawer.inert=true;}catch(_){}
          keyDrawer.setAttribute('aria-hidden','true');
          togBtn.classList.remove('on');
          scheduleFitRows();
        }else{
          panel.classList.remove('open');
          togBtn.classList.remove('on');
        }
      }
      syncKeyChip();
    });

    /* 移调后墨迹会按「歌+调」换到新桶，新调是空的。
       以前到这儿就没下文了：笔记还在原调的桶里，界面上却没有任何入口把它带过来，
       用户只能自己再移回去看 —— 也就是「移调完没办法再放回去」。
       坐标是归一化存的（相对谱面框的 0–1），移调不改行结构，所以搬过去仍然对得上。
       只在「旧调有、新调没有」时提示一次，不覆盖新调已有的笔记。 */
    function offerInkCarryOver(prevKey,nextKey){
      if(!prevKey||prevKey===nextKey) return;
      if(typeof inkCtl==='undefined'||!inkCtl) return;
      const prefixFrom='cecp-score-ink:'+s.id+'@'+prevKey;
      const prefixTo='cecp-score-ink:'+s.id+'@'+nextKey;
      const toCopy=[];
      try{
        const pageCount=Math.max(1,getScorePages().length);
        for(let i=0;i<pageCount;i++){
          const suf=i===0?'':('#p'+(i+1));
          const from=localStorage.getItem(prefixFrom+suf);
          const to=localStorage.getItem(prefixTo+suf);
          if(from&&!to)toCopy.push([prefixTo+suf,from]);
        }
      }catch(_){ return; }
      if(!toCopy.length) return;
      showToastAction(`${prevKey} 调的笔记没跟过来`,'带过来',()=>{
        try{ toCopy.forEach(([k,v])=>localStorage.setItem(k,v)); }catch(_){ showToast('存不下了，浏览器存储可能已满'); return; }
        inkCtl.attach();
        showToast(`笔记已复制到 ${nextKey} 调`);
      });
    }

    function updateScoreChords(){
      const allLbs=getScoreLbs();
      if(!allLbs.length)allLbs.push(lbDiv);
      if(s.align!=='strict'||staffOn||!scoreBuilt||!panel.classList.contains('open')||lastFitSignature!==panelInner.clientWidth+':'+scoreRevision)return false;
      const chords=[];
      allLbs.forEach(curLb=>curLb.querySelectorAll('.p-chord[data-source-chord]').forEach(c=>chords.push(c)));
      if(!chords.length)return false;
      const semitones=calcCapo(curKey,s.origKey||'C').st;
      // Rhythm and lyrics have not changed: update only the original chord symbols.
      chords.forEach(chord=>{
        const stack=CecpStrictAlign.splitChordStack(chord.dataset.sourceChord);
        chord.classList.toggle('p-chord-multi',stack.length>1);
        if(stack.length===1){
          setChordContentEx(chord,trChordEx(stack[0],semitones,preferFlat,trChord),setChordContent);
          chordChipDecorate(chord);
        }else{
          chord.replaceChildren();
          stack.slice().reverse().forEach(symbol=>{
            const line=_div('p-chord-stk');
            setChordContentEx(line,trChordEx(symbol,semitones,preferFlat,trChord),setChordContent);
            chordChipDecorate(line);chord.appendChild(line);
          });
        }
        chordFitPrepare(chord);
      });
      // Read geometry once after all writes. Wider spellings fall back to a full fit.
      for(const curLb of allLbs){
        const pg=curLb.closest('.sw-page');
        if(!pg||pg.hidden)continue;
        const paper=pg.getBoundingClientRect();
        for(const row of curLb.querySelectorAll('.prev-row')){
          let right=-Infinity;
          const gap=CHORD_FIT_GAP*scoreHeightScale(row);
          for(const chord of row.querySelectorAll('.p-chord:not(.empty)')){
            const ink=chordFitInk(chord);
            if(ink.L<right+gap-0.5||ink.L<paper.left||ink.R>paper.right)return false;
            right=ink.R;
          }
        }
      }
      return true;
    }
    function setCurrentKey(nextKey){
      if(nextKey===curKey)return;
      const prevInkKey=curKey;
      curKey=nextKey;
      _activeDetailKey=curKey;
      syncKeyChip();
      if(_mpPanelOpen&&_mpCurrentSong&&_mpCurrentSong.id===s.id)_mpSetPitchUi(_mpPitchSemi,_mpPitchMode);
      const spelling=parseKeyName(curKey);
      preferFlat=needFlat(spelling.root,spelling.suf);
      setSongState(s.id,{lastKey:curKey});
      renderHomePanels();
      renderKeyButtons();
      if(updateScoreChords())updateTranspositionInfo();
      else renderScore();
      // 切调后重挂墨迹层并换到对应存储桶，完整重排和局部更新共用此路径。
      if(typeof inkCtl!=='undefined'&&inkCtl)inkCtl.attach();
      offerInkCarryOver(prevInkKey,curKey);
      // 投影联动: 若面板开着这首歌, 移调后重算分页并推当前页
      if(projState.songId===s.id&&projState.panel&&projState.panel.classList.contains('open')) projRebuild();
    }
    function addQuickKey(label,handler){
      const b=document.createElement('button');
      b.className='sw-kb';
      b.type='button';
      b.textContent=label;
      b.addEventListener('click',handler);
      quickKeys.appendChild(b);
      return b;
    }
    addQuickKey('-1',()=>setCurrentKey(stepKeyName(curKey,-1)));
    addQuickKey('原调',()=>setCurrentKey(s.origKey||'C'));
    addQuickKey('+1',()=>setCurrentKey(stepKeyName(curKey,1)));
    function renderKeyButtons(){
      const keys=KEY_SET_AUTO;
      const selected=NOTE_MAP[parseKeyName(curKey).root];
      if(kg.children.length===keys.length){
        Array.from(kg.children).forEach(button=>button.classList.toggle('on',NOTE_MAP[button.dataset.key]===selected));
        return;
      }
      kg.innerHTML='';
      keys.forEach(k=>{
        const b=document.createElement('button');
        b.className='sw-kb'+(NOTE_MAP[k]===NOTE_MAP[parseKeyName(curKey).root]?' on':'');
        b.type='button';
        b.dataset.key=k;
        b.textContent=k;
        b.addEventListener('click',()=>setCurrentKey(k));
        kg.appendChild(b);
      });
    }
    renderKeyButtons();

    const tools=document.createElement('div');tools.className='sw-tools';
    const toolsRow=document.createElement('div');toolsRow.className='sw-tools-row';

    /* GoodNotes 式图标条（2026-08）：一排 24×24 线稿图标 + 分隔线，
       替代原来的 emoji 文字胶囊。功能与回调一个都没动，只换了长相。 */
    const SW_ICONS={
      pen:'<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
      hl:'<path d="M9.5 13.5 5 18v2.5h2.5L12 16"/><path d="m9.5 13.5 6.8-6.8a1.8 1.8 0 0 1 2.5 0l-1.5-1.5a1.8 1.8 0 0 1 2.5 0l1 1a1.8 1.8 0 0 1 0 2.5L14 15.5"/><path d="M4 22h16"/>',
      eraser:'<path d="M20 20H8.5l-4.2-4.2a2 2 0 0 1 0-2.8L13 4.3a2 2 0 0 1 2.8 0l4.9 4.9a2 2 0 0 1 0 2.8L13 19.7"/><path d="M8.5 20 5 16.5"/>',
      undo:'<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6.7 3L3 13"/>',
      trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
      share:'<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
      download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
      youtube:'<rect x="2.6" y="5.6" width="18.8" height="12.8" rx="3.6"/><path d="m10.2 9.2 5 2.8-5 2.8z" fill="currentColor" stroke="none"/>',
      lrc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h4"/>',
      sliders:'<path d="M4 6h10"/><path d="M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h4"/><path d="M12 12h8"/><circle cx="10" cy="12" r="2"/><path d="M4 18h10"/><path d="M18 18h2"/><circle cx="16" cy="18" r="2"/>',
      /* 三种笔型的小图标（照 intercom 那套线稿） */
      penFountain:'<path d="M17.6 3.4a1.9 1.9 0 0 1 2.7 2.7l-9.4 9.4-3.6 1 1-3.6z"/><path d="M13.6 6.4l3.6 3.6"/><path d="M4 20.5c2.6-.4 4-1.6 4.6-3"/>',
      penBall:'<path d="M16.9 3.9a1.6 1.6 0 0 1 2.3 2.3L9 16.4l-3.1.8.8-3.1z"/><path d="M14.6 6.2l3.2 3.2"/>',
      penBrush:'<path d="M15.8 4.4a1.7 1.7 0 0 1 2.4 0l1.4 1.4a1.7 1.7 0 0 1 0 2.4l-8.2 8.2-3.8-3.8z"/><path d="M7.6 12.6c-1.9 1-2.4 3.1-3.1 5.4 2.4-.6 4.5-1.1 5.5-3"/>',
      /* 形状 / 文字 / 重做（照 intercom 的线稿风格） */
      shape:'<rect x="3.5" y="3.5" width="11" height="11" rx="1.6"/><circle cx="15" cy="15" r="5.5"/>',
      text:'<path d="M5 6.5V5h14v1.5"/><path d="M12 5v14"/><path d="M9 19h6"/>',
      redo:'<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6.7 3L21 13"/>',
      shape_line:'<path d="M5 19L19 5"/>',
      shape_rect:'<rect x="4.5" y="6.5" width="15" height="11" rx="1.6"/>',
      shape_ellipse:'<ellipse cx="12" cy="12" rx="7.5" ry="5.5"/>',
      shape_arrow:'<path d="M5 19L19 5"/><path d="M12.5 5H19v6.5"/>',
      chevdown:'<circle cx="12" cy="12" r="9"/><path d="m8.5 10.5 3.5 3.5 3.5-3.5"/>'
    };
    const swIcoSvg=(name)=>CONSOLE_ICONS[name]?icon(name,22):'<svg class="ml-console-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">'+SW_ICONS[name]+'</svg>';
    const swIcoBtn=(name,label)=>{
      const b=document.createElement('button');
      b.type='button';b.className='sw-ico-btn';
      b.setAttribute('aria-label',label);
      b.innerHTML=swIcoSvg(name);
      /* 悬停 350ms / 长按 480ms 弹小气泡说明用途(不用原生 title,免得双重提示) */
      scoreInkTipBind(b,label);
      return b;
    };
    const swSep=()=>{const sp=document.createElement('span');sp.className='sw-tools-sep';return sp;};

    /* ═══ 墨迹工具条（照 cecp-intercom / GoodNotes 那套重做）═══
       工具：笔 / 荧光笔 / 形状 / 文字 / 橡皮 ｜ 撤销 / 重做 / 清空
       交互与 intercom 一致：
         · 激活的工具带 ∨ 与绿点
         · 点未激活的工具 → 激活并「在它正下方」弹出设置面板（不是旁边再放一个按钮）
         · 面板开着时再点它 → 关掉工具，回到正常滚谱
         · 一开始画 → 面板自动收起，工具还在
         · 面板收起后再点它 → 重新弹面板
       面板挂在工具条下方而不是 portal 到 body：嵌入模式的显隐 CSS 走
       #music-library 后代选择器，portal 出去会失效（节拍器弹窗同理）。 */
    const INK_TOOLS=[
      {id:'pen',   icon:'pen',    label:'笔'},
      {id:'hl',    icon:'hl',     label:'荧光笔'},
      {id:'shape', icon:'shape',  label:'形状'},
      {id:'text',  icon:'text',   label:'文字'},
      {id:'erase', icon:'eraser', label:'橡皮擦'}
    ];
    /* 色板照 intercom：前两行常用色，第三行中性色 */
    const INK_PALETTE=[
      '#E8453C','#F0883E','#F2CF45','#38B44A','#4FC3E8','#2F73E8','#A55CE0','#EE6FA8',
      '#B03A31','#C2622B','#B99327','#2C7A45','#2A7186','#2350C0','#6D34C4','#9C2B7A',
      '#FFFFFF','#D8D8D8','#9A9A9A','#5A5A5A','#262626'
    ];
    const inkPop=document.createElement('div');
    inkPop.className='sw-ink-pop';inkPop.hidden=true;
    const inkBtns={};
    let inkPopFor='';                       /* 面板当前显示的是哪个工具 */

    /* 多页墨迹门面：单页沿用原 key (songId@key)，多页从第 2 页起按 #p2/#p3 分桶，共用工具设置与状态回调 */
    const inkPageCtls=[];
    let activeInkIdx=0;
    const syncInkUiState=()=>{
      const primary=inkPageCtls[0];if(!primary)return;
      const cur=primary.getTool();
      INK_TOOLS.forEach(t=>{
        const b=inkBtns[t.id];if(!b)return;
        b.classList.toggle('is-on',cur===t.id);
      });
      const act=inkPageCtls[activeInkIdx]||primary;
      inkUndoBtn.disabled=!act.canUndo()&&!inkPageCtls.some(c=>c.canUndo());
      inkRedoBtn.disabled=!act.canRedo()&&!inkPageCtls.some(c=>c.canRedo());
      inkClearBtn.disabled=!inkPageCtls.some(c=>c.hasStrokes());
      if(cur==='none'){inkPopHide();}
      else if(!inkPop.hidden&&inkPopFor!==cur)buildInkPop(cur);
    };
    const makeInkPageCtl=(hostLb,idx)=>{
      const ctl=scoreInkCreate({
        host:hostLb,
        getKey:()=>s.id+'@'+curKey+(idx===0?'':('#p'+(idx+1))),
        onState:syncInkUiState
      });
      hostLb.addEventListener('pointerdown',()=>{activeInkIdx=idx;},true);
      return ctl;
    };
    inkPageCtls.push(makeInkPageCtl(lbDiv,0));
    const inkCtl={
      attach:()=>{
        const lbs=getScoreLbs();
        if(!lbs.length)lbs.push(lbDiv);
        // 清理已移除的多余页控制器
        while(inkPageCtls.length>lbs.length){
          const old=inkPageCtls.pop();
          try{old.destroy();}catch(_){}
        }
        const ref=inkPageCtls[0];
        const curTool=ref?ref.getTool():'none';
        const curOpts=ref?ref.getOpts():null;
        for(let i=0;i<lbs.length;i++){
          if(!inkPageCtls[i]){
            const nc=makeInkPageCtl(lbs[i],i);
            if(curOpts)nc.setOpts(curOpts);
            if(curTool&&curTool!=='none')nc.setTool(curTool);
            inkPageCtls[i]=nc;
          }
          inkPageCtls[i].attach();
        }
        if(activeInkIdx>=inkPageCtls.length)activeInkIdx=0;
        syncInkUiState();
      },
      getTool:()=>inkPageCtls[0]?inkPageCtls[0].getTool():'none',
      getOpts:()=>inkPageCtls[0]?inkPageCtls[0].getOpts():{},
      getToolColor:t=>inkPageCtls[0]?inkPageCtls[0].getToolColor(t):'#C0392B',
      penTypes:()=>inkPageCtls[0]?inkPageCtls[0].penTypes():[],
      eraseSizes:()=>inkPageCtls[0]?inkPageCtls[0].eraseSizes():3,
      previewTo:(cv,t)=>{if(inkPageCtls[0])inkPageCtls[0].previewTo(cv,t);},
      setTool:t=>{inkPageCtls.forEach(c=>c.setTool(t));syncInkUiState();},
      setColor:col=>{inkPageCtls.forEach(c=>c.setColor(col));syncInkUiState();},
      setOpts:o=>{inkPageCtls.forEach(c=>c.setOpts(o));syncInkUiState();},
      undo:()=>{const a=inkPageCtls[activeInkIdx];if(a&&a.canUndo()){a.undo();return;}const alt=inkPageCtls.find(c=>c.canUndo());if(alt)alt.undo();},
      redo:()=>{const a=inkPageCtls[activeInkIdx];if(a&&a.canRedo()){a.redo();return;}const alt=inkPageCtls.find(c=>c.canRedo());if(alt)alt.redo();},
      clearAll:()=>{const a=inkPageCtls[activeInkIdx];if(a&&a.hasStrokes()){a.clearAll();return;}inkPageCtls.forEach(c=>{if(c.hasStrokes())c.clearAll();});},
      canUndo:()=>inkPageCtls.some(c=>c.canUndo()),
      canRedo:()=>inkPageCtls.some(c=>c.canRedo()),
      hasStrokes:()=>inkPageCtls.some(c=>c.hasStrokes())
    };

    const inkPopHide=()=>{
      inkPop.hidden=true;inkPopFor='';
      /* 收起时回到「贴在工具条下方」的默认位置，下次打开不会莫名其妙飘在角落 */
      inkPopPos=null;inkPop.classList.remove('is-moved');
      inkPop.style.left='';inkPop.style.top='';
    };
    /* 面板定位：① 箭头对准当前工具按钮 ② 上下自动翻转。
       默认挂在工具条下方；下方装不下而上方装得下时翻到上面（箭头跟着翻），
       两边都装不下就选空间大的那侧并让面板自己滚动。 */
    function positionPop(){
      if(inkPop.hidden||!inkPopFor)return;
      const b=inkBtns[inkPopFor];if(!b)return;
      const rowR=toolsRow.getBoundingClientRect();
      const h=inkPop.offsetHeight||inkPop.getBoundingClientRect().height;
      const GAP=12;
      const below=window.innerHeight-rowR.bottom-GAP;
      const above=rowR.top-GAP;
      let up=false;
      if(h>below&&above>below)up=true;          /* 下面塞不下、上面更宽敞 → 往上弹 */
      inkPop.classList.toggle('is-up',up);
      /* 两边都不够时给个最大高度让它自己滚，别被视口切掉 */
      inkPop.style.maxHeight=Math.max(160,(up?above:below))+'px';
      const br=b.getBoundingClientRect(),pr=inkPop.getBoundingClientRect();
      if(!pr.width)return;
      const cx=br.left+br.width/2-pr.left;
      inkPop.style.setProperty('--arrow-x',Math.max(16,Math.min(pr.width-16,cx))+'px');
    }
    /* 视口变化/滚动后重新判断上下 */
    window.addEventListener('resize',()=>{if(!inkPop.hidden)positionPop();});
    window.addEventListener('scroll',()=>{if(!inkPop.hidden)positionPop();},true);

    /* ── 面板内的零件 ───────────────────────────── */
    const inkSlider=(key,label,min,max,step,val,fmt)=>{
      const row=document.createElement('div');row.className='sw-ink-row';
      const t=document.createElement('div');t.className='sw-ink-rowtop';
      const nm=document.createElement('span');nm.textContent=label;
      const vv=document.createElement('span');vv.className='sw-ink-val';vv.textContent=fmt(val);
      t.appendChild(nm);t.appendChild(vv);
      const r=document.createElement('input');
      r.type='range';r.min=min;r.max=max;r.step=step;r.value=val;r.className='sw-ink-range';
      r.setAttribute('aria-label',label);
      r.addEventListener('input',()=>{
        const v=parseFloat(r.value);vv.textContent=fmt(v);
        const o={};o[key]=v;inkCtl.setOpts(o);drawInkPreview();
      });
      row.appendChild(t);row.appendChild(r);return row;
    };
    const inkToggle=(label,on,fn)=>{
      const row=document.createElement('button');
      row.type='button';row.className='sw-ink-toggle';
      row.setAttribute('aria-pressed',on?'true':'false');
      const sp=document.createElement('span');sp.textContent=label;
      const sw=document.createElement('span');sw.className='sw-ink-switch';sw.innerHTML='<i></i>';
      row.appendChild(sp);row.appendChild(sw);
      row.addEventListener('click',()=>{
        const next=row.getAttribute('aria-pressed')!=='true';
        row.setAttribute('aria-pressed',next?'true':'false');fn(next);
      });
      return row;
    };
    const inkSection=(txt)=>{
      const d=document.createElement('div');d.className='sw-ink-sub';d.textContent=txt;return d;
    };
    const inkCard=(...kids)=>{
      const g=document.createElement('div');g.className='sw-ink-group';
      kids.forEach(k=>k&&g.appendChild(k));return g;
    };
    const inkPalette=(tool)=>{
      const wrap=document.createElement('div');wrap.className='sw-ink-colors';
      const cur=inkCtl.getToolColor(tool);
      INK_PALETTE.forEach(c=>{
        const b=document.createElement('button');
        b.type='button';b.className='sw-ink-swatch'+(c.toLowerCase()===String(cur).toLowerCase()?' on':'');
        b.style.background=c;b.dataset.c=c;
        b.setAttribute('aria-label','颜色 '+c);
        b.addEventListener('click',()=>{
          inkCtl.setColor(c);
          wrap.querySelectorAll('.sw-ink-swatch').forEach(x=>x.classList.toggle('on',x.dataset.c===c));
          drawInkPreview();
        });
        wrap.appendChild(b);
      });
      return wrap;
    };
    const previewCv=document.createElement('canvas');
    previewCv.className='sw-ink-preview';previewCv.width=560;previewCv.height=150;
    const drawInkPreview=()=>{
      const t=inkCtl.getTool();
      if(t==='pen'||t==='hl')inkCtl.previewTo(previewCv,t);
    };

    /* ── 五个工具各自的面板 ─────────────────────── */
    function buildInkPop(tool){
      const o=inkCtl.getOpts();
      inkPopFor=tool;
      inkPop.innerHTML='';
      const head=document.createElement('div');head.className='sw-ink-head';
      head.textContent=(INK_TOOLS.find(t=>t.id===tool)||{}).label||'';
      inkPop.appendChild(head);

      if(tool==='pen'||tool==='hl'){
        inkPop.appendChild(previewCv);
      }
      if(tool==='pen'){
        const types=document.createElement('div');types.className='sw-ink-types';
        inkCtl.penTypes().forEach(pt=>{
          const b=document.createElement('button');b.type='button';
          b.className='sw-ink-type'+(o.pen===pt.id?' on':'');
          b.innerHTML=swIcoSvg(pt.id==='fountain'?'penFountain':(pt.id==='ball'?'penBall':'penBrush'))
            +'<span>'+pt.name+'</span>';
          b.addEventListener('click',()=>{inkCtl.setOpts({pen:pt.id});buildInkPop(tool);});
          types.appendChild(b);
        });
        inkPop.appendChild(types);
        inkPop.appendChild(inkCard(
          inkSlider('width','笔尖',0.6,10,0.2,o.width,v=>Math.round((v-0.6)/9.4*100)+'%'),
          inkSlider('press','压力灵敏度',0,1,0.05,o.press,v=>Math.round(v*100)+'%'),
          inkSlider('flat','笔尖扁平度',0,1,0.05,o.flat,v=>v<0.05?'圆头':(v>0.95?'凿头':Math.round(v*100)+'%')),
          inkSlider('stab','画笔稳定性',0,1,0.05,o.stab,v=>Math.round(v*100)+'%')
        ));
      }else if(tool==='hl'){
        inkPop.appendChild(inkCard(
          inkSlider('hlWidth','笔尖',4,30,1,o.hlWidth,v=>Math.round((v-4)/26*100)+'%'),
          inkSlider('hlAlpha','不透明度',0.1,0.9,0.05,o.hlAlpha,v=>Math.round(v*100)+'%'),
          inkSlider('stab','画笔稳定性',0,1,0.05,o.stab,v=>Math.round(v*100)+'%')
        ));
      }else if(tool==='shape'){
        const row=document.createElement('div');row.className='sw-ink-shapes';
        [['line','直线'],['rect','矩形'],['ellipse','椭圆'],['arrow','箭头']].forEach(([id,name])=>{
          const b=document.createElement('button');b.type='button';
          b.className='sw-ink-shape'+(o.shape===id?' on':'');
          b.setAttribute('aria-label',name);
          b.innerHTML=swIcoSvg('shape_'+id);
          b.addEventListener('click',()=>{inkCtl.setOpts({shape:id});buildInkPop(tool);});
          row.appendChild(b);
        });
        inkPop.appendChild(row);
        inkPop.appendChild(inkCard(
          inkSlider('shapeWidth','线宽',0.6,10,0.2,o.shapeWidth,v=>Math.round((v-0.6)/9.4*100)+'%')
        ));
        inkPop.appendChild(inkSection('设置'));
        inkPop.appendChild(inkCard(
          inkToggle('填充颜色',o.shapeFill,v=>inkCtl.setOpts({shapeFill:v}))
        ));
      }else if(tool==='text'){
        inkPop.appendChild(inkCard(
          inkSlider('fontSize','字号',10,48,1,o.fontSize,v=>Math.round(v)+'px')
        ));
      }else if(tool==='erase'){
        const row=document.createElement('div');row.className='sw-ink-types';
        [['fine','精细橡皮擦'],['std','标准橡皮擦'],['stroke','笔画橡皮擦']].forEach(([id,name])=>{
          const b=document.createElement('button');b.type='button';
          b.className='sw-ink-type'+(o.eraseType===id?' on':'');
          b.innerHTML=swIcoSvg('eraser')+'<span>'+name+'</span>';
          b.addEventListener('click',()=>{inkCtl.setOpts({eraseType:id});buildInkPop(tool);});
          row.appendChild(b);
        });
        inkPop.appendChild(row);
        const hint=document.createElement('div');hint.className='sw-ink-hint';
        hint.textContent=o.eraseType==='stroke'?'碰到就整根擦掉。'
          :(o.eraseType==='fine'?'判定范围更小，擦得更准。':'高效擦除，不留任何痕迹。');
        inkPop.appendChild(hint);
        const sizes=document.createElement('div');sizes.className='sw-ink-sizes';
        for(let i=0;i<inkCtl.eraseSizes();i++){
          const b=document.createElement('button');b.type='button';
          b.className='sw-ink-size'+(o.eraseSize===i?' on':'');
          b.setAttribute('aria-label','橡皮大小 '+(i+1));
          const dot=document.createElement('span');
          dot.style.cssText='display:block;border-radius:50%;background:currentColor;width:'+(9+i*8)+'px;height:'+(9+i*8)+'px;';
          b.appendChild(dot);
          b.addEventListener('click',()=>{inkCtl.setOpts({eraseSize:i});buildInkPop(tool);});
          sizes.appendChild(b);
        }
        inkPop.appendChild(sizes);
        inkPop.appendChild(inkSection('设置'));
        inkPop.appendChild(inkCard(
          inkToggle('只擦荧光笔',o.eraseHlOnly,v=>inkCtl.setOpts({eraseHlOnly:v}))
        ));
      }
      if(tool!=='erase'){
        inkPop.appendChild(inkSection('颜色'));
        inkPop.appendChild(inkPalette(tool));
      }
      bindInkPopDrag(head);
      inkPop.hidden=false;
      drawInkPreview();
      requestAnimationFrame(positionPop);
    }

    /* 面板可拖动（照 intercom）：按住标题栏拖到顺手的位置。
       一旦拖过就切成 fixed 定位并记住坐标，换工具重建面板时保持在原处；
       只有关掉工具才回到「贴在工具条下方」的默认位置。
       ⚠️ 只有 musiclib 做这个 —— youth 那边保持现在的样式，不加拖动。 */
    let inkPopPos=null;                     /* {x,y} 视口坐标，null=还没拖过 */
    function bindInkPopDrag(handle){
      if(inkPopPos){                        /* 重建面板后把位置还原回去 */
        inkPop.classList.add('is-moved');
        inkPop.style.left=inkPopPos.x+'px';inkPop.style.top=inkPopPos.y+'px';
      }
      let drag=null;
      handle.addEventListener('pointerdown',(ev)=>{
        const r=inkPop.getBoundingClientRect();
        drag={dx:ev.clientX-r.left,dy:ev.clientY-r.top,w:r.width,h:r.height};
        inkPop.classList.add('is-moved');
        inkPop.style.left=r.left+'px';inkPop.style.top=r.top+'px';
        try{handle.setPointerCapture(ev.pointerId);}catch(_){}
        ev.preventDefault();
      });
      handle.addEventListener('pointermove',(ev)=>{
        if(!drag)return;
        ev.preventDefault();
        /* 夹在视口内，别拖出屏幕外找不回来 */
        const x=Math.max(6,Math.min(window.innerWidth-drag.w-6,ev.clientX-drag.dx));
        const y=Math.max(6,Math.min(window.innerHeight-drag.h-6,ev.clientY-drag.dy));
        inkPop.style.left=x+'px';inkPop.style.top=y+'px';
        inkPopPos={x:x,y:y};
      });
      const endDrag=()=>{drag=null;};
      handle.addEventListener('pointerup',endDrag);
      handle.addEventListener('pointercancel',endDrag);
    }

    /* ── 工具按钮 ───────────────────────────────── */
    INK_TOOLS.forEach(t=>{
      const b=document.createElement('button');
      b.type='button';b.className='sw-ico-btn sw-ink-tool';
      b.setAttribute('aria-label',t.label);
      b.innerHTML=swIcoSvg(t.icon)+'<i class="sw-ink-chev"></i><i class="sw-ink-dot"></i>';
      scoreInkTipBind(b,t.label);
      /* 三段循环（照 GoodNotes：点一下先选中，再点才开设置）：
           ① 没选中 → 只选中，不弹面板（想马上画就直接画）
           ② 已选中且面板收着 → 弹出设置面板
           ③ 已选中且面板开着 → 收面板 + 退出工具，回到正常滚谱 */
      b.addEventListener('click',()=>{
        const cur=inkCtl.getTool();
        if(cur!==t.id){                     /* ① 只选中 */
          inkCtl.setTool(t.id);
          inkPopHide();
        }else if(inkPop.hidden){            /* ② 第二次点：弹面板 */
          buildInkPop(t.id);
        }else{                              /* ③ 第三次点：收面板并退出工具 */
          inkCtl.setTool(t.id);             /* setTool 同值会切回 none */
          inkPopHide();
        }
      });
      inkBtns[t.id]=b;
    });
    /* 一开始画就把面板收起来（工具还在），免得挡着谱 */
    lbDiv.addEventListener('pointerdown',()=>{if(!inkPop.hidden)inkPopHide();},true);

    const inkUndoBtn=swIcoBtn('undo','撤销');
    inkUndoBtn.addEventListener('click',()=>inkCtl.undo());
    const inkRedoBtn=swIcoBtn('redo','重做');
    inkRedoBtn.addEventListener('click',()=>inkCtl.redo());
    const inkClearBtn=swIcoBtn('trash','清空本页笔记');
    inkClearBtn.addEventListener('click',()=>inkCtl.clearAll());
    inkUndoBtn.disabled=true;inkRedoBtn.disabled=true;inkClearBtn.disabled=true;

    /* ── 悬浮工具条（照 intercom 的 .cf-ink-bar）──
       深色胶囊条浮在谱面上方，左侧一根小竖条是拖动把手，右端一个钮收成小圆球。
       收起态只显示当前工具的图标，再点展开。位置与收起状态都记在 localStorage。 */
    const inkGrip=document.createElement('span');
    inkGrip.className='sw-ink-grip';inkGrip.setAttribute('aria-hidden','true');
    const inkMini=document.createElement('button');
    inkMini.type='button';inkMini.className='sw-ink-mini';
    inkMini.setAttribute('aria-label','展开工具条');
    const inkFold=swIcoBtn('chevdown','收起工具条');

    /* 复位按钮：只在工具条被拖走之后才出现。
       原来这条拖到哪就固定在哪（位置还存进 localStorage 跨会话保留），
       但没有任何把它放回原处的入口 —— 一旦拖到挡住谱子的地方就只能靠再拖，
       而"原位"具体在哪根本没有参照。所以给一个明确的一键复位。
       不用双击把手代替：触屏上没有可靠的双击，而这条主要就是在平板上拖。 */
    const inkReset=swIcoBtn('undo','把工具条放回原位');
    inkReset.classList.add('sw-ink-reset');
    inkReset.hidden=true;

    toolsRow.appendChild(inkGrip);
    toolsRow.appendChild(inkReset);
    INK_TOOLS.forEach(t=>toolsRow.appendChild(inkBtns[t.id]));
    toolsRow.appendChild(swSep());
    toolsRow.appendChild(inkUndoBtn);
    toolsRow.appendChild(inkRedoBtn);
    toolsRow.appendChild(inkClearBtn);
    /* ⚠️ 不要在这里挂 lyricHlCreateController（CECP-LYRIC-HL 的画笔+调色板）。
       2026-09-10 试挂过：功能本身是好的（能标、刷新后还在、清空也正常），
       但它自带一套内联样式的 UI —— 红笔 + 彩色椭圆 + 橡皮 + 「清空」文字按钮，
       与本工具条 2026-08 改成的「GoodNotes 式 24×24 线稿图标」完全不是一个风格，
       而且墨迹工具条里已经有荧光笔和调色板，并排放像是重复了两套。
       musiclib 一直没挂它**不是漏了，是风格不兼容**。
       真要在 musiclib 上歌词标记，得先给它做一套 .sw-ico-btn 风格的入口，
       那是设计任务，不是接线任务。youth-engine 那边风格不同，照挂无妨（L5731）。 */
    /* ── 这四个不是笔记功能 ──────────────────────────────────────────
       分享 / 下载图片 / YouTube / 下载LRC 原本挤在墨迹工具条里，
       和钢笔、荧光笔、橡皮、撤销混成一排 —— 工具条应该只放"画"的东西。
       它们其实是「对这首歌做的事」，跟 移调 / 变速练习 / 节拍器 同类，
       所以归到下面那条练习工具行 practiceRow。
       仍旧在这个闭包里创建：它们要用 s / curKey / lbDiv / wrap，
       搬去页头得为此打通作用域，不值得。 */
    const asPracticeChip=(el,label)=>{
      el.classList.remove('sw-ico-btn','sw-ico-yt');
      el.classList.add('ml-practice-chip');
      const sp=document.createElement('span'); sp.textContent=label;
      el.appendChild(sp);
      return el;
    };

    const shareBtn=swIcoBtn('share','分享');
    shareBtn.addEventListener('click',()=>shareSong(s));

    const exportBtn=swIcoBtn('download','下载图片');
    exportBtn.addEventListener('click',async()=>{
      if(exportBtn.disabled) return;
      /* 忙碌态用类名转圈，不再改 textContent（图标按钮里没有文字可改）;
         状态提示本来就有 showToast，文字态是冗余的 */
      exportBtn.disabled=true;
      exportBtn.classList.add('is-busy');
      isExportingScore=true;
      let restorePanel=null;
      let restoreLyricsWrap=null;
      try{
        let pages;
        const panelWasOpen=panel.classList.contains('open');
        const wasLyricsMode=scoreModeShell.classList.contains('mode-lyrics');
        if(wasLyricsMode){
          const fallbackW=Math.max(320,scoreMain.clientWidth||practiceRow.clientWidth||720);
          const prevDisplay=wrap.style.getPropertyValue('display'),prevDisplayPri=wrap.style.getPropertyPriority('display');
          const prevPos=wrap.style.getPropertyValue('position'),prevPosPri=wrap.style.getPropertyPriority('position');
          const prevLeft=wrap.style.getPropertyValue('left'),prevLeftPri=wrap.style.getPropertyPriority('left');
          const prevTop=wrap.style.getPropertyValue('top'),prevTopPri=wrap.style.getPropertyPriority('top');
          const prevWidth=wrap.style.getPropertyValue('width'),prevWidthPri=wrap.style.getPropertyPriority('width');
          const prevZ=wrap.style.getPropertyValue('z-index'),prevZPri=wrap.style.getPropertyPriority('z-index');
          const prevPe=wrap.style.getPropertyValue('pointer-events'),prevPePri=wrap.style.getPropertyPriority('pointer-events');
          wrap.style.setProperty('display','block','important');
          wrap.style.setProperty('position','fixed','important');
          wrap.style.setProperty('left','-20000px','important');
          wrap.style.setProperty('top','0','important');
          wrap.style.setProperty('width',fallbackW+'px','important');
          wrap.style.setProperty('z-index','-1','important');
          wrap.style.setProperty('pointer-events','none','important');
          restoreLyricsWrap=()=>{
            const rest=(p,v,pri)=>{ if(v) wrap.style.setProperty(p,v,pri); else wrap.style.removeProperty(p); };
            rest('display',prevDisplay,prevDisplayPri);
            rest('position',prevPos,prevPosPri);
            rest('left',prevLeft,prevLeftPri);
            rest('top',prevTop,prevTopPri);
            rest('width',prevWidth,prevWidthPri);
            rest('z-index',prevZ,prevZPri);
            rest('pointer-events',prevPe,prevPePri);
          };
        }
        if(staffOn)await staffRenderPending;
        let onRetryPrepare=null;
        if(staffOn){
          if(!staffPanel.querySelector('.ml-staff-page svg'))await renderStaff();
          await waitFontsForExport();
          await waitPaint2();
          pages=Array.from(staffPanel.querySelectorAll('.ml-staff-page'));
          onRetryPrepare=async()=>{
            await waitFontsForExport(2500);
            await renderStaff();
            await waitPaint2();
            return Array.from(staffPanel.querySelectorAll('.ml-staff-page'));
          };
        }else if(hasRenderedScore){
          /* 有结构化谱就一律导出排好的简谱：原图谱自带一套标题/副标题，
             再叠上导出图自己的标题就会出现两个歌名。移调面板收起或正处于展开动画时，
             临时取消过渡并撑开到自然高度（导出后复原），避免截到一半就停住。 */
          const prevTransition=panel.style.transition;
          const prevAnimation=panel.style.animation;
          const prevHeight=panel.style.height;
          const prevMaxHeight=panel.style.maxHeight;
          const prevOverflow=panel.style.overflow;
          const prevOpacity=panel.style.opacity;
          const prevLbTransition=lbDiv.style.transition;
          const prevLbOpacity=lbDiv.style.opacity;
          panel.style.transition='none';
          panel.style.animation='none';
          panel.style.height='auto';
          panel.style.maxHeight='none';
          panel.style.overflow='visible';
          panel.style.opacity='1';
          lbDiv.style.transition='none';
          lbDiv.style.opacity='1';
          if(!panelWasOpen)panel.classList.add('open');
          clearTimeout(_fitAfterOpen);_fitAfterOpen=0;
          cancelAnimationFrame(fitRaf);fitRaf=0;
          panelAnimatingOpen=false;
          const curPage=ensureScorePage();
          const allPagesBefore=getScorePages();
          const prevHiddenStates=allPagesBefore.map(p=>p.hidden);
          const prevPageTransitions=allPagesBefore.map(p=>p.style.transition);
          allPagesBefore.forEach(p=>{p.style.transition='none';p.classList.remove('is-fitting');p.hidden=false;});
          restorePanel=()=>{
            if(!panelWasOpen)panel.classList.remove('open');
            panel.style.height=prevHeight;
            panel.style.maxHeight=prevMaxHeight;
            panel.style.overflow=prevOverflow;
            panel.style.opacity=prevOpacity;
            panel.style.animation=prevAnimation;
            lbDiv.style.opacity=prevLbOpacity;
            lbDiv.style.transition=prevLbTransition;
            allPagesBefore.forEach((p,i)=>{p.style.transition=prevPageTransitions[i]||'';p.hidden=!!prevHiddenStates[i];});
            syncPageViewMode();
            void panel.offsetHeight;
            panel.style.transition=prevTransition;
          };
          if(!scoreBuilt){renderScore({skipFit:true});inkCtl.attach();}
          await waitFontsForExport();
          const curSig=panelInner.clientWidth+':'+scoreRevision;
          const needsFit=!panelWasOpen||panelAnimatingOpen||!lastFitSignature||curSig!==lastFitSignature||curPage.classList.contains('is-fitting')||!lbDiv.style.transform.includes('scale(');
          if(needsFit){
            fitRows();
            lastFitSignature=panelInner.clientWidth+':'+scoreRevision;
            observedWidth=panelInner.clientWidth;
          }
          pages=getScorePages();
          pages.forEach(p=>{p.hidden=false;p.classList.remove('is-fitting');const plb=p.querySelector('.sw-lb');if(plb){plb.style.transition='none';plb.style.opacity='1';}});
          await waitPaint2();
          onRetryPrepare=async()=>{
            await waitFontsForExport(2500);
            fitRows();
            lastFitSignature=panelInner.clientWidth+':'+scoreRevision;
            observedWidth=panelInner.clientWidth;
            const nextPages=getScorePages();
            nextPages.forEach(p=>{p.hidden=false;p.classList.remove('is-fitting');const plb=p.querySelector('.sw-lb');if(plb)plb.style.opacity='1';});
            await waitPaint2();
            return nextPages;
          };
        }else{
          pages=Array.from(imagePanel.querySelectorAll('.ml-score-image-page'));
          await Promise.all(pages.flatMap(page=>Array.from(page.querySelectorAll('img')).map(img=>ensureExportImgLoaded(img))));
        }
        try{
          if(!pages.length||pages.some(page=>!page))throw new Error('no rendered score page');
          await exportRenderedScorePng(pages,{title:s.title,song:s,key:hasRenderedScore?curKey:s.origKey,onRetryPrepare});
        }finally{
          if(restorePanel){restorePanel();restorePanel=null;}
          if(restoreLyricsWrap){restoreLyricsWrap();restoreLyricsWrap=null;}
        }
        showToast('图片已下载');
      }catch(err){
        showToast('导出失败，请重试');
        try{ console.error('[musiclib] export transpose image failed',err); }catch(_){}
      }finally{
        isExportingScore=false;
        if(restorePanel){restorePanel();restorePanel=null;}
        if(restoreLyricsWrap){restoreLyricsWrap();restoreLyricsWrap=null;}
        setTimeout(()=>{
          exportBtn.disabled=false;
          exportBtn.classList.remove('is-busy');
        },1200);
      }
    });
    /* 四个都挂到练习工具行；工具条那边一个都不留 */
    shareRow.appendChild(asPracticeChip(shareBtn,'分享'));
    shareRow.appendChild(asPracticeChip(exportBtn,'下载图片'));

    if(s.youtube){
      const yt=document.createElement('a');
      yt.className='sw-ico-btn sw-ico-yt';yt.href=s.youtube;yt.target='_blank';
      yt.setAttribute('aria-label','YouTube');
      yt.innerHTML=swIcoSvg('youtube');
      shareRow.appendChild(asPracticeChip(yt,'YouTube'));
    }
    if(s.lrc){
      const lrc=document.createElement('a');lrc.className='sw-ico-btn';
      lrc.href=s.lrc;lrc.target='_blank';
      lrc.setAttribute('aria-label','LRC 歌词文件');
      lrc.innerHTML=swIcoSvg('lrc');
      shareRow.appendChild(asPracticeChip(lrc,'歌词文件'));
    }
    // 工具排（荧光笔/分享/下载图片）跟移调联动——荧光笔画在当前调的谱上、
    // 下载导出的也是当前调，必须贴着谱放（谱上方）；节拍器没有联动，垫底，
    // 练习行的「节拍器」chip 会滚过来。
    /* 收起态：整条缩成一个圆钮，只显示当前工具图标（照 intercom 的 .mini） */
    const INK_BAR_KEY='cecp-ink-bar';
    let inkBarState=(()=>{try{return JSON.parse(localStorage.getItem(INK_BAR_KEY)||'null')||{};}catch(_){return {};}})();
    const saveBarState=()=>{try{localStorage.setItem(INK_BAR_KEY,JSON.stringify(inkBarState));}catch(_){}};
    function syncMini(){
      const t=inkCtl.getTool();
      const icon=(INK_TOOLS.find(x=>x.id===t)||INK_TOOLS[0]).icon;
      inkMini.innerHTML=swIcoSvg(icon);
    }
    function setFolded(on){
      inkBarState.folded=!!on;saveBarState();
      tools.classList.toggle('is-mini',!!on);
      if(on){inkPopHide();syncMini();}
    }
    inkFold.addEventListener('click',()=>setFolded(true));
    inkMini.addEventListener('click',(e)=>{if(!barDrag.moved)setFolded(false);});
    toolsRow.appendChild(inkFold);
    tools.appendChild(inkMini);

    /* 整条可拖动：把手拖展开态，圆钮本身拖收起态。位置存视口坐标。 */
    const barDrag={moved:false};
    /* 上边界不是视口顶，是详情页那条 fixed 顶栏的下沿。
       原来上下都按 6px 夹，于是往上一拖就压在「返回 / 歌名 / 本堂 / 投影」上面，
       两层都还能点，看着就是糊在一起。
       还有还原那一步以前完全不夹：换个窗口大小、手机转个屏，
       上次存的坐标可能整条落到屏幕外，工具条就"不见了"。
       所以夹取单独抽出来，拖动和还原共用同一份。 */
    /* 回到「跟着谱面走」的默认位置：清掉存的坐标 + 摘掉 is-moved（那个类才是 position:fixed 的来源） */
    const resetBarPos=()=>{
      inkBarState.x=null; inkBarState.y=null; saveBarState();
      tools.classList.remove('is-moved');
      tools.style.left=''; tools.style.top='';
      syncResetBtn();
    };
    const syncResetBtn=()=>{ inkReset.hidden=!tools.classList.contains('is-moved'); };
    const clampBarPos=(x,y,w,h)=>{
      const hd=root.querySelector('#ml-detail-header');
      const top=(hd&&hd.getBoundingClientRect().bottom>0?hd.getBoundingClientRect().bottom:0)+8;
      return {
        x:Math.max(6,Math.min(window.innerWidth-w-6,x)),
        y:Math.max(top,Math.min(window.innerHeight-h-6,y))
      };
    };
    function bindBarDrag(handle){
      let d=null;
      handle.addEventListener('pointerdown',(ev)=>{
        const r=tools.getBoundingClientRect();
        d={dx:ev.clientX-r.left,dy:ev.clientY-r.top,w:r.width,h:r.height};
        barDrag.moved=false;
        tools.classList.add('is-moved','dragging');
        tools.style.left=r.left+'px';tools.style.top=r.top+'px';
        try{handle.setPointerCapture(ev.pointerId);}catch(_){}
        ev.preventDefault();
      });
      handle.addEventListener('pointermove',(ev)=>{
        if(!d)return;ev.preventDefault();barDrag.moved=true;
        const {x,y}=clampBarPos(ev.clientX-d.dx,ev.clientY-d.dy,d.w,d.h);
        tools.style.left=x+'px';tools.style.top=y+'px';
        inkBarState.x=x;inkBarState.y=y;
      });
      const end=()=>{if(d){d=null;tools.classList.remove('dragging');saveBarState();syncResetBtn();
        setTimeout(()=>{barDrag.moved=false;},0);}};
      handle.addEventListener('pointerup',end);
      handle.addEventListener('pointercancel',end);
    }
    inkReset.addEventListener('click',resetBarPos);
    bindBarDrag(inkGrip);bindBarDrag(inkMini);
    /* 还原上次的位置与收起状态 */
    if(inkBarState.x!=null&&inkBarState.y!=null){
      tools.classList.add('is-moved');
      /* 还原也要夹一次：这一帧工具条还没量到真实尺寸，先用存的坐标摆上，
         下一帧拿到 getBoundingClientRect 再纠正回可视范围内。 */
      tools.style.left=inkBarState.x+'px';tools.style.top=inkBarState.y+'px';
      requestAnimationFrame(()=>{
        const r=tools.getBoundingClientRect();
        if(!r.width) return;
        const {x,y}=clampBarPos(inkBarState.x,inkBarState.y,r.width,r.height);
        tools.style.left=x+'px';tools.style.top=y+'px';
        inkBarState.x=x;inkBarState.y=y;saveBarState();
      });
    }
    syncResetBtn();
    // 每次打开歌谱先展开完整工具栏；收起是当前页面的临时选择。
    setFolded(false);

    if(hasRenderedScore&&toolsRow.children.length){tools.appendChild(toolsRow);tools.appendChild(inkPop);practiceActions.prepend(tools);}
    // 墨迹层的初次挂载在下方 renderScore() 之后(那里才真正建好谱内容);
    // 移调重渲染后在 setCurrentKey 里再挂。attach 幂等,多挂无害。

    /* 节拍器改成「点 chip 弹小窗」：原来它是垫在谱底的一大块，要滚到底才看得见。
       三条硬约束（踩了就是线上事故）：
       ① 绝不 portal 到 document.body —— 嵌入模式的显隐 CSS 用 `#music-library ... .ml-met`
          选择器、🥁 按钮用 root.querySelector('.ml-met')，portal 出去两个都失效；
       ② wrapper 必须挂在每首歌重建的 scoreModeShell 里，否则换歌会留鬼影（点开始只有第一份变停止）；
       ③ createMetronome 内部一行不改 —— startMetronome/stopMetronome 靠
          document.querySelector('.ml-met-toggle') 找按钮，假设全页只有一份；
          且「开始」必须仍由用户直接点击触发，那是 iOS 解锁 AudioContext 的时机，
          改成「打开弹窗即自动起拍」会让 iOS 全程静音。 */
    {
      const metPop=document.createElement('div');
      metPop.className='ml-met-pop';metPop.hidden=true;
      const metClose=document.createElement('button');
      metClose.className='ml-met-pop-x';metClose.type='button';
      metClose.setAttribute('aria-label','关闭节拍器');metClose.textContent='×';
      metClose.onclick=()=>{metPop.hidden=true;syncMetroChip();};
      metPop.appendChild(metClose);
      metPop.appendChild(createMetronome(s.bpm || 72));
      scoreModeShell.appendChild(metPop);
    }

    function renderImageScore(){
      imagePanel.innerHTML='';
      if(!hasImageScore) return;
      const scoreDiv=document.createElement('div');
      scoreDiv.className='sw-score ml-score-image-score';
      const scoreTop=document.createElement('div');
      scoreTop.className='sw-score-top';
      const lbl=document.createElement('span');
      lbl.className='sw-score-lbl';
      lbl.textContent='原图谱';
      const keyBadge=document.createElement('span');
      keyBadge.className='sw-score-key';
      keyBadge.textContent='原调 '+(s.origKey||'—');
      scoreTop.appendChild(lbl);
      scoreTop.appendChild(keyBadge);
      scoreDiv.appendChild(scoreTop);
      const hint=document.createElement('div');
      hint.className='ml-score-image-hint';
      hint.textContent='图片谱保持原始内容，不会随当前调移调。';
      scoreDiv.appendChild(hint);
      scoreImages.forEach((src,index)=>{
        const page=document.createElement('figure');
        page.className='ml-score-image-page';
        const cap=document.createElement('figcaption');
        cap.textContent=scoreImages.length>1?`第 ${index+1} / ${scoreImages.length} 页`:'原始图片谱';
        const img=document.createElement('img');
        img.src=src;
        img.loading='lazy';
        img.alt=(s.title||'诗歌')+' 原图谱 '+(index+1);
        img.addEventListener('load',()=>page.classList.add('is-loaded'));
        img.addEventListener('error',()=>{
          page.classList.add('is-error');
          const err=document.createElement('div');
          err.className='ml-score-image-error';
          err.textContent='这张图片谱加载失败，可以尝试打开原图。';
          page.appendChild(err);
        },{once:true});
        img.addEventListener('click',()=>openLightbox(src,scoreImages));
        const actions=document.createElement('div');
        actions.className='ml-score-image-actions';
        const open=document.createElement('a');
        open.href=src;
        open.target='_blank';
        open.rel='noopener';
        open.textContent='打开原图';
        actions.appendChild(open);
        page.appendChild(cap);
        page.appendChild(img);
        page.appendChild(actions);
        scoreDiv.appendChild(page);
      });
      imagePanel.appendChild(scoreDiv);
    }
    renderImageScore();

    function updateTranspositionInfo(){
      const info=calcCapo(curKey,s.origKey||'C');
      kPill.textContent='1 = '+curKey;
      const keyTxt=['1='+curKey,s.timeSign||''].filter(Boolean).join('   ');
      panel?.querySelectorAll('.sw-page-head-key').forEach(pgKey=>{pgKey.textContent=keyTxt;});
      const allPages=getScorePages();
      if(allPages.length>1){
        allPages.forEach((pg,idx)=>{
          if(idx===0)return;
          const pNum=pg.querySelector('.sw-page-head-page-num');
          if(pNum)pNum.textContent=[keyTxt,(idx+1)+' / '+allPages.length].filter(Boolean).join('   ·   ');
        });
      }
      if(curKey===(s.origKey||'C')){
        capoEl.className='sw-capo plain';
        capoEl.querySelector('.sw-capo-t').textContent='原调演奏';
        capoEl.querySelector('.sw-capo-s').textContent='不需要变调夹';
        capoEl.querySelector('.sw-capo-n').textContent='—';
      }else if(info.capo===0){
        capoEl.className='sw-capo plain';
        capoEl.querySelector('.sw-capo-t').textContent='不需要变调夹';
        capoEl.querySelector('.sw-capo-s').textContent='按 '+info.playKey+' 调指法演奏';
        capoEl.querySelector('.sw-capo-n').textContent='开放';
      }else{
        capoEl.className='sw-capo';
        capoEl.querySelector('.sw-capo-t').textContent='变调夹夹第 '+info.capo+' 格';
        capoEl.querySelector('.sw-capo-s').textContent='按 '+info.playKey+' 调指法 → 实际 '+curKey;
        capoEl.querySelector('.sw-capo-n').textContent=info.capo;
      }
    }
    function renderScore(opts){
      scoreBuilt=true;scoreRevision++;
      updateTranspositionInfo();
      const st=calcCapo(curKey,s.origKey||'C').st,useFlat=preferFlat;
      lbDiv.innerHTML='';
      const sections=s.sections||[];
      sectionMetaCache=sections.map(sec=>({name:sec.name||'',hidden:(sec.name||'').trim()===(s.title||'').trim()}));
      extraPages.forEach(p=>{try{p.remove();}catch(_){}});
      extraPages=[];
      while(inkPageCtls.length>1){try{inkPageCtls.pop().destroy();}catch(_){}}
      if(pageBarEl){pageBarEl.remove();pageBarEl=null;}
      for(let secIdx=0;secIdx<sections.length;secIdx++){
        const sec=sections[secIdx];
        const se=_div('sw-lsec');
        const sn=_div('sw-lsec-name');sn.textContent=sec.name||'';if((sec.name||'').trim()===(s.title||'').trim())sn.style.display='none';se.appendChild(sn);
        const secLines=sec.lines||[];
        for(let lineIdx=0;lineIdx<secLines.length;lineIdx++){
          const line=secLines[lineIdx];
          const le=_div('sw-lline');
          le.setAttribute('data-sec-idx',String(secIdx));
          le.setAttribute('data-line-idx',String(lineIdx));
          if(!Array.isArray(line)&&line&&(line.pageBreak===true||line.pageBreak===1||line.pageBreak==='true')){
            le.setAttribute('data-page-break','1');
          }
          if(choralIsMultiPartLine(line)){
            const chRow=choralBuildLineRow(line,{
              show:{chord:true,jianpu:true,lyric:true,pinyin:false},
              bold:!!line.b,st,useFlat,
              parseJpToken,makeBarline,makeTimeSignature,
              trChord:(sym,s2,uf)=>trChordEx(sym,s2,uf,trChord),
              setChordContent:(el,tx)=>setChordContentEx(el,tx,setChordContent),
              setLyricContent:(el,tx)=>setLyricContentEx(el,tx,setLyricContent),
              chordChipDecorate,chordFitPrepare,normLyricText,songLyricRows,
              alignRow:CecpStrictAlign.alignRow,tokenizeN:CecpStrictAlign.tokenizeN,
              isDualAtom:CecpStrictAlign.isDualAtom,splitChordStack:CecpStrictAlign.splitChordStack,
              splitTrailingPunct:CecpStrictAlign.splitTrailingPunct
            });
            chRow.setAttribute('data-sec-idx',String(secIdx));
            chRow.setAttribute('data-line-idx',String(lineIdx));
            le.appendChild(chRow);se.appendChild(le);
            continue;
          }
          const row=_div('sw-lrow prev-row'+((!Array.isArray(line)&&line.b)?' bold':''));
          row.setAttribute('data-sec-idx',String(secIdx));
          row.setAttribute('data-line-idx',String(lineIdx));
          const segs=Array.isArray(line)?line:(line.line||[]);
          let voltaWrap=null,voltaWaitEnd=false;
          for(let sgi=0;sgi<segs.length;sgi++){
            const seg=segs[sgi];
            if(!segIsRenderableBlock(seg))continue;
            if(segIsLabelBlock(seg)){
              if(s.align==='strict'){   // 严格模式：段落标记独立一行(不与弧线/和弦挤)
                const lw=_div('strict-label-row');
                const lh=segRenderLabelBlock(seg,row);
                const ltag=lh.querySelector('.sec-label');
                if(ltag){ltag.style.position='relative';ltag.style.top=((Number(seg.dy)||0))+'px';ltag.style.fontSize='13px';lw.appendChild(ltag);}
                else lw.appendChild(lh);
                le.appendChild(lw);
                continue;
              }
              (voltaWrap||row).appendChild(segRenderLabelBlock(seg,row));continue;
            }
            if(s.align==='strict'){
              const _vs=getVoltaStartLabel(seg.n);
              if(_vs){
                if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
                row.classList.add('has-volta');voltaWrap=document.createElement('span');voltaWrap.className='prev-volta';voltaWrap.setAttribute('data-v',_vs+'.');
                voltaWaitEnd=voltaHasMatchingEnd(segs,sgi);
              }
              buildStrictSegColumnsML(seg,st,useFlat,(!Array.isArray(line)&&line.b),(voltaWrap||row),{chord:true,jianpu:true,lyric:true,pinyin:false});
              if(voltaWrap&&hasVoltaEnd(seg.n)){voltaWrap.classList.add('closed');row.appendChild(voltaWrap);voltaWrap=null;voltaWaitEnd=false;}
              else if(voltaWrap&&!voltaWaitEnd){row.appendChild(voltaWrap);voltaWrap=null;}
              continue;
            }
            const segEl=_div('prev-seg');
            const chord=document.createElement('div');
            chord.className='p-chord'+(seg.chord?'':' empty');
            setChordContentEx(chord,seg.chord?trChordEx(seg.chord,st,useFlat,trChord):'\u00a0',setChordContent);
            chordChipDecorate(chord);
            segEl.appendChild(chord);
            segEl.appendChild(renderNStr(seg.n||'',{inlineTimeSign:getSegInlineTimeSign(seg)}));
            songLyricKeys(seg).forEach((key,j)=>{
                  const ly=document.createElement('div');ly.className='p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+((!Array.isArray(line)&&line.b)?' bold':'');
              setLyricContentEx(ly,normLyricText(seg[key]||String.fromCharCode(160)),setLyricContent);segEl.appendChild(ly);
            });
            const _vn=getVoltaStartLabel(seg.n);
            if(_vn){
              if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
              row.classList.add('has-volta');
              voltaWrap=document.createElement('span');
              voltaWrap.className='prev-volta';
              voltaWrap.setAttribute('data-v',_vn+'.');
              voltaWaitEnd=voltaHasMatchingEnd(segs,sgi);
            }
            (voltaWrap||row).appendChild(segEl);
            if(voltaWrap&&hasVoltaEnd(seg.n)){voltaWrap.classList.add('closed');row.appendChild(voltaWrap);voltaWrap=null;voltaWaitEnd=false;}
            else if(voltaWrap&&!voltaWaitEnd){row.appendChild(voltaWrap);voltaWrap=null;}
          }
          if(voltaWrap)row.appendChild(voltaWrap);
          if(!Array.isArray(line)&&line){
            const firstSlot=row.querySelector('.prev-seg.p-slot,.prev-seg');
            const nLyCount=firstSlot?firstSlot.querySelectorAll('.p-lyric').length:0;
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
          le.appendChild(row);se.appendChild(le);
        }
        lbDiv.appendChild(se);
      }
      if(Array.isArray(s.sectionLabels)&&s.sectionLabels.length){
        attachFreeSectionLabels(lbDiv,s.sectionLabels);
      }
      lyricHlApply(lbDiv,s.id);
      try{if(canStaff&&staffOn)renderStaff();}catch(_){restoreSimple();}
      if(!(opts&&opts.skipFit))scheduleFitRows();
    }
    function fitRows(){
      if(canStaff&&staffOn)return;
      if(!lbDiv.isConnected||!lbDiv.parentNode)return;
      /* ⚡ 面板收起时直接不排。
         详情页默认显示的是上方那张**静态谱面图**，而这份交互式谱面被 .sw-panel
         裁成 0 高，用户一眼都看不到 —— 可它照样要跑完整条排版流水线。
         实测开一首歌因此冻结主线程 ~337ms（长任务 226ms + 207ms），
         期间强制同步布局丈量约 5300 次：
           getBoundingClientRect 2366 / getComputedStyle 1641 / offsetWidth 1276。
         更亏的是这活会做两遍 —— 用户真点「移调」时，togBtn 的 click handler
         里那句 scheduleFitRows() 会原样再算一次。
         所以收起状态直接跳过：开歌不再卡，展开面板时才排（那时本来就要排）。
         ⚠️ 依赖 togBtn click handler 里已有的 scheduleFitRows()，改那里要一起看。
         ⚠️ 导出/投影走的是克隆节点的独立重排路径，不吃这条守卫。 */
      if(panel && !panel.classList.contains('open')) return;
      const pageEl=ensureScorePage();       // 幂等：把 lbDiv 套进 .sw-page（A4 纸）
      /* 纸要跟下面的原图卡片一样宽：把 .sw-wrap 的左右 padding 吃掉(panel 负 margin)，
         玻璃卡(panelInner)补回同样的正 margin 保持原宽。数值实测取自 computed style，
         各断点(26/16/14px)都自动跟。 */
      const wrapEl=panel.parentElement;
      if(wrapEl){
        const wcs=getComputedStyle(wrapEl);
        const padL=parseFloat(wcs.paddingLeft)||0,padR=parseFloat(wcs.paddingRight)||0;
        panel.style.marginLeft=(-padL)+'px';panel.style.marginRight=(-padR)+'px';
        panelInner.style.marginLeft=padL+'px';panelInner.style.marginRight=padR+'px';
      }
      const host=panel;                     // 纸的宽度基准 = 撑到 wrap 全宽的 panel
      const inkCvs=lbDiv.querySelector('.cecp-ink-layer');
      if(inkCvs)inkCvs.style.display='none';
      const hideExtraInk=()=>{getScorePages().forEach(p=>{const ic=p.querySelector('.cecp-ink-layer');if(ic)ic.style.display='none';});};
      hideExtraInk();
      try{
      if(extraPages.length||pageBarEl||lbDiv.querySelectorAll('.sw-lline').length===0)reassembleScoreLines();
      resetScoreFit();
      normalizePreviewRowHeights();

      if(s.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:ML_JUSTIFY_ROWS});
      const chMinW=choralMeasureNaturalMaxWidth(lbDiv);
      if(ML_JUSTIFY_ROWS)justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),chMinW?{targetWidth:chMinW}:undefined);
      let natural=measureNaturalScore();
      if(!natural)return;
      natural.height=relayoutRowExtras()||natural.height;

      const pageW=Math.max(1,host.clientWidth||natural.width);
      const pageH=pageW*A4_RATIO;
      const pScale=pageW/2000;
      const hdr=computeA4HeaderMetrics(s,s.title,false,null,{pageIndex:0,totalPages:1});
      const headerH2000=hdr.headerHeight;
      const footerH2000=hdr.footerHeight;
      const availH2000=Math.max(1,2000*A4_RATIO-headerH2000-footerH2000);
      const rowCount=lbDiv.querySelectorAll('.sw-lrow').length;
      const looseInnerW=Math.max(1,natural.width-24);
      const sidePad2000=64;
      const availW2000=2000-sidePad2000*2;
      const targetContentW=availW2000*pScale;
      const ch=Math.max(1,availH2000*pScale);
      const hasChoral=!!lbDiv.querySelector('.sw-choral-row');
      const rowStretchMax=hasChoral?3.0:STRETCH_MAX;
      const MIN_READABLE_SCALE_2000=hasChoral?1.45:1.95;

      // 检测显式换页（忽略全曲首行）与自动分页兜底
      const lineEls=Array.from(lbDiv.querySelectorAll('.sw-lline'));
      const hasExplicitBreak=lineEls.some((le,idx)=>idx>0&&le.getAttribute('data-page-break')==='1');
      const unspreadFill=(natural.height*(availW2000/looseInnerW))/availH2000;
      const looseScale2000=availW2000/looseInnerW;
      let forceMultiPage=hasExplicitBreak;
      if(!forceMultiPage&&lineEls.length>1&&unspreadFill>1.005){
        // 试算紧缩 + 最大横向拉宽后是否仍低于可读缩放阈值（避免把 16 行硬缩成极小字体）
        const tightEstH=natural.height*0.85;
        const stretchLimitW=looseInnerW*rowStretchMax;
        const estSingleScale=Math.min(availW2000/looseInnerW,availH2000/Math.max(1,tightEstH));
        const estStretchedScale=Math.min(availW2000/Math.min(stretchLimitW,Math.max(looseInnerW,(tightEstH*availW2000)/availH2000)),availH2000/Math.max(1,tightEstH));
        if(Math.max(estSingleScale,estStretchedScale)<MIN_READABLE_SCALE_2000){
          forceMultiPage=true;
        }
      }

      const applySingleHeaderFoot=(pg,pHdr,curLb,curPageW,curPScale)=>{
        const pgRect=pg.getBoundingClientRect();
        const rowRects=Array.from(curLb.querySelectorAll('.sw-lrow'),r=>r.getBoundingClientRect()).filter(b=>b.width>0);
        const scoreLeft2000=rowRects.length?Math.min(220,Math.max(40,(Math.min(...rowRects.map(b=>b.left))-pgRect.left)/curPScale)):sidePad2000;
        const scoreRight2000=rowRects.length?Math.min(220,Math.max(40,(pgRect.right-Math.max(...rowRects.map(b=>b.right)))/curPScale)):sidePad2000;
        const keyText=['1='+curKey,s.timeSign||''].filter(Boolean).join('   ');
        scorePageRenderHeadFoot(pg,pHdr,{prefix:'sw-page',pScale:curPScale,sidePad:sidePad2000,scoreLeft:scoreLeft2000,scoreRight:scoreRight2000,keyText,bpm:s.bpm});
      };

      const renderMultiPage=()=>{
        resetScoreFit(lbDiv);
        // 测量分页行高时先按紧凑间距估算（避免刚好 8 行被松间距虚撑成 3 页，如 16 行应收敛为 8+8 两页）
        if(!hasExplicitBreak)lbDiv.classList.add('sw-a4-tight');
        normalizePreviewRowHeights(lbDiv);
        if(s.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:ML_JUSTIFY_ROWS});
        const baseChW=choralMeasureNaturalMaxWidth(lbDiv);
        if(ML_JUSTIFY_ROWS)justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),baseChW?{targetWidth:baseChW}:undefined);
        const baseNat=measureNaturalScore(lbDiv);
        if(!baseNat)return false;
        baseNat.height=relayoutRowExtras(0,lbDiv)||baseNat.height;
        const baseInnerW=Math.max(1,baseNat.width-24);
        const rawBaseScale2000=availW2000/baseInnerW;
        // 合唱四声部单行高度约为单声部 2~3 倍，分页预算按舒适可读比例上限估算，避免 16 行被拆成 6 页
        const baseScale2000=hasChoral?Math.min(rawBaseScale2000,1.75):rawBaseScale2000;
        const hdrCont=computeA4HeaderMetrics(s,s.title,false,null,{pageIndex:1,totalPages:2});
        const contAvailH2000=Math.max(1,2000*A4_RATIO-hdrCont.headerHeight-hdrCont.footerHeight);
        const page1AvailNat=availH2000/baseScale2000;
        const contAvailNat=contAvailH2000/baseScale2000;
        // 显式换页时允许单页略微紧缩，仅在确实低于可读下限时再自动二次拆分
        const expCapRatio=hasExplicitBreak?Math.max(1,baseScale2000/MIN_READABLE_SCALE_2000):1;
        const allLinesNow=Array.from(lbDiv.querySelectorAll('.sw-lline'));
        let prevSec=-1,prevBot=lbDiv.getBoundingClientRect().top;
        const lineItems=allLinesNow.map((le,idx)=>{
          const si=parseInt(le.getAttribute('data-sec-idx'),10)||0;
          const secStart=si!==prevSec;
          const se=le.closest('.sw-lsec');
          const sn=secStart&&se?se.querySelector('.sw-lsec-name'):null;
          const secHeadH=(sn&&sn.style.display!=='none')?(sn.getBoundingClientRect().height+6):0;
          const lr=le.getBoundingClientRect();
          const spanH=Math.max(1,lr.bottom-(secStart&&sn&&sn.style.display!=='none'?sn.getBoundingClientRect().top:lr.top));
          const gapH=idx>0?Math.max(0,lr.top-prevBot):0;
          prevBot=Math.max(prevBot,lr.bottom);
          prevSec=si;
          return {el:le,si,secStart,secHeadH,secHeadIncluded:secStart,secGap:idx>0&&secStart?Math.min(20,gapH):4,height:spanH,pageBreak:idx>0&&le.getAttribute('data-page-break')==='1'};
        });
        const pageGroups=scorePagePartitionLines(lineItems,{
          page1AvailH:page1AvailNat*expCapRatio,
          contAvailH:contAvailNat*expCapRatio,
          auto:!hasExplicitBreak
        });
        if(pageGroups.length<=1)return false;

        // 分发各页 .sw-lline 到独立 .sw-page > .sw-lb
        const totalPages=pageGroups.length;
        const builtPages=[pageEl];
        const builtLbs=[lbDiv];
        for(let p=1;p<totalPages;p++){
          const eLb=document.createElement('div');
          eLb.className='sw-lb sw-lb-zoomable';
          eLb.dataset.pageIndex=String(p);
          const ePg=createPageShell(eLb,true);
          pagesHost.appendChild(ePg);
          extraPages.push(ePg);
          builtPages.push(ePg);
          builtLbs.push(eLb);
        }
        const seenSecOnRender=new Set();
        const inkNode=lbDiv.querySelector('.cecp-ink-layer');
        builtLbs.forEach(curLb=>{curLb.innerHTML='';});
        pageGroups.forEach((idxs,pIdx)=>{
          const targetLb=builtLbs[pIdx];
          let curSi=-1,curSec=null;
          idxs.forEach(iIdx=>{
            const it=lineItems[iIdx];
            if(it.si!==curSi){
              curSi=it.si;
              curSec=document.createElement('div');
              curSec.className='sw-lsec';
              const firstTime=!seenSecOnRender.has(it.si);
              seenSecOnRender.add(it.si);
              if(firstTime){
                const sn=document.createElement('div');
                sn.className='sw-lsec-name';
                const sm=sectionMetaCache[it.si];
                sn.textContent=sm?sm.name:'';
                if(sm&&sm.hidden)sn.style.display='none';
                curSec.appendChild(sn);
              }
              targetLb.appendChild(curSec);
            }
            curSec.appendChild(it.el);
          });
        });
        if(inkNode)lbDiv.appendChild(inkNode);

        // 统一所有页面宽度，跨页计算梁/弧，确保跨页连音弧线在页尾开口、下页首行收口
        const runMultiLayout=(tight)=>{
          let maxNatW=0;
          builtLbs.forEach(curLb=>{
            resetScoreFit(curLb);
            if(tight)curLb.classList.add('sw-a4-tight');
            normalizePreviewRowHeights(curLb);
            if(s.align==='strict')layoutStrictChordsAll(curLb,{skipTight:ML_JUSTIFY_ROWS});
            curLb.querySelectorAll('.sw-lrow').forEach(row=>{
              const pd=row.style.display,pw=row.style.width;
              row.style.display='inline-flex';row.style.width='max-content';
              const rw=Math.max(row.scrollWidth,row.offsetWidth);
              if(rw>maxNatW)maxNatW=rw;
              row.style.display=pd;row.style.width=pw;
            });
          });
          if(!maxNatW)return null;
          let sharedNatW=maxNatW+24;
          const allChMinW=choralMeasureNaturalMaxWidth(pagesHost);
          if(allChMinW>maxNatW){maxNatW=allChMinW;sharedNatW=maxNatW+24;}
          if(ML_JUSTIFY_ROWS){
            builtLbs.forEach(curLb=>{
              justifyScoreRows(curLb.querySelectorAll('.sw-lrow'),{targetWidth:maxNatW,ratio:STRETCH_RATIO});
            });
          }
          builtLbs.forEach(curLb=>{
            curLb.style.width=sharedNatW+'px';
            if(s.align==='strict')curLb.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
            else curLb.querySelectorAll('.sec-label-holder').forEach(h=>{if(h.cecpPlaceSecLabel)h.cecpPlaceSecLabel();});
          });
          // 关键：以整个 pagesHost 为范围跨页配对连音弧 / 延音弧！
          layoutStrictArcsAll(pagesHost);
          builtLbs.forEach(curLb=>{
            positionVoltaRails(curLb);
            choralLayoutExtras(curLb,hasChoral?{targetWidth:maxNatW}:undefined);
            resolveStrictLabelCollisions(curLb);
            layoutFreeSectionLabels(curLb);
          });
          const heights=builtLbs.map(curLb=>curLb.scrollHeight||1);
          return {sharedNatW,heights};
        };

        let mp=runMultiLayout(false);
        if(!mp)return false;
        const pageHdrs=builtPages.map((_,idx)=>computeA4HeaderMetrics(s,s.title,false,null,{pageIndex:idx,totalPages}));
        const pageAvails=pageHdrs.map(h=>Math.max(1,2000*A4_RATIO-h.headerHeight-h.footerHeight));
        const calcScale=state=>{
          const iW=Math.max(1,state.sharedNatW-24);
          let sc=targetContentW/iW;
          for(let i=0;i<state.heights.length;i++){
            sc=Math.min(sc,(pageAvails[i]*pScale)/state.heights[i]);
          }
          return sc;
        };
        let sharedScale=calcScale(mp);
        if(sharedScale/pScale<availW2000/Math.max(1,mp.sharedNatW-24)*0.96){
          mp=runMultiLayout(true)||mp;
          sharedScale=calcScale(mp);
        }
        sharedScale=Math.min(sharedScale,SHORT_MAX_SCALE*pScale);
        if(!isFinite(sharedScale)||sharedScale<=0)sharedScale=1;

        builtPages.forEach((pg,idx)=>{
          const curLb=builtLbs[idx];
          const pHdr=pageHdrs[idx];
          const pAvail2000=pageAvails[idx];
          const curNatH=mp.heights[idx];
          const curRowCount=curLb.querySelectorAll('.sw-lrow').length;
          const unspreadH2000=curNatH*(sharedScale/pScale);
          const isShortPage=unspreadH2000/pAvail2000<0.74;
          let offY=pHdr.headerHeight*pScale;
          if(isShortPage){
            const slack2000=Math.max(0,pAvail2000-unspreadH2000);
            const topGap2000=Math.min(54,slack2000*0.06);
            const botGap2000=Math.max(120,Math.min(240,slack2000*0.22));
            const maxExtra=Math.max(0,curRowCount-1)*185;
            const tgtH2000=unspreadH2000+Math.min(Math.max(0,slack2000-topGap2000-botGap2000),maxExtra);
            fillScoreHeight(curNatH,tgtH2000*pScale/sharedScale,curLb);
            offY=(pHdr.headerHeight+topGap2000)*pScale;
          }else{
            const tgtH2000=Math.max(0,pAvail2000-24);
            if(unspreadH2000<tgtH2000)fillScoreHeight(curNatH,tgtH2000*pScale/sharedScale,curLb);
          }
          layoutFreeSectionLabels(curLb);
          pg.style.width=pageW.toFixed(1)+'px';
          pg.style.height=pageH.toFixed(1)+'px';
          pg.dataset.scoreMode=isShortPage?'short':'full';
          const offX=(pageW-mp.sharedNatW*sharedScale)/2;
          curLb.style.transformOrigin='left top';
          curLb.style.transform='translate('+offX.toFixed(1)+'px,'+offY.toFixed(1)+'px) scale('+sharedScale+')';
          curLb.style.width=mp.sharedNatW+'px';
          applySingleHeaderFoot(pg,pHdr,curLb,pageW,pScale);
        });

        pageBarEl=scorePageBuildNavBar(totalPages,{
          initialMode:pageViewMode,
          onMode:nextMode=>{pageViewMode=nextMode;syncPageViewMode();},
          onPage:(nextIdx,mode)=>{
            pageViewIdx=nextIdx;
            syncPageViewMode();
            if(mode==='scroll'&&builtPages[nextIdx])builtPages[nextIdx].scrollIntoView({behavior:'smooth',block:'start'});
          },
          onExportCurrent:async curIdx=>{
            const tgtPage=builtPages[curIdx];
            if(!tgtPage||isExportingScore)return;
            isExportingScore=true;
            const wasHidden=tgtPage.hidden;
            tgtPage.hidden=false;
            try{
              await waitFontsForExport();
              await waitPaint2();
              await exportRenderedScorePng([tgtPage],{title:s.title,song:s,key:curKey,pageIndex:curIdx,totalPages});
              showToast('第 '+(curIdx+1)+' 页已下载');
            }catch(err){
              showToast('导出失败，请重试');
              try{console.error('[musiclib] export single page failed',err);}catch(_){}
            }finally{
              tgtPage.hidden=wasHidden;
              isExportingScore=false;
            }
          }
        });
        pagesHost.insertBefore(pageBarEl,pageEl);
        syncPageViewMode();
        return true;
      };

      if(forceMultiPage){
        const didMulti=renderMultiPage();
        if(didMulti)return;
        reassembleScoreLines();
        resetScoreFit();
        normalizePreviewRowHeights();
        if(s.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:ML_JUSTIFY_ROWS});
        const reChW=choralMeasureNaturalMaxWidth(lbDiv);
        if(ML_JUSTIFY_ROWS)justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),reChW?{targetWidth:reChW}:undefined);
        natural=measureNaturalScore();
        if(!natural)return;
        natural.height=relayoutRowExtras()||natural.height;
      }

      // Deterministic, viewport-independent short-song check measured BEFORE fillScoreHeight.
      const isShort=rowCount>0&&unspreadFill<0.74;
      if(isShort){
        if(targetContentW/looseInnerW>SHORT_MAX_SCALE*pScale){
          const labelMarks=secLabelsSnapshot(lbDiv);
          const shortTargetW=Math.min((2000-sidePad2000*2)/SHORT_MAX_SCALE,looseInnerW*1.35);
          if(ML_JUSTIFY_ROWS&&shortTargetW>looseInnerW+1){
            justifyScoreRowsClear(lbDiv);
            if(s.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:ML_JUSTIFY_ROWS});
            const chMinWShort=Math.max(shortTargetW,choralMeasureNaturalMaxWidth(lbDiv));
            justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),{targetWidth:chMinWShort,ratio:STRETCH_RATIO});
            if(hasChoral)choralLayoutExtras(lbDiv,{targetWidth:chMinWShort});
            const shortNat=measureNaturalScore();
            if(shortNat)natural=shortNat;
            natural.height=relayoutRowExtras(hasChoral?chMinWShort:0)||natural.height;
          }
          secLabelsRestore(labelMarks);
          natural.height=lbDiv.scrollHeight||natural.height;
        }else{
          resolveStrictLabelCollisions(lbDiv);
          natural.height=lbDiv.scrollHeight||natural.height;
        }
      }else if(looseInnerW*ch<natural.height*targetContentW){
        const labelMarks=secLabelsSnapshot(lbDiv);
        lbDiv.classList.add('sw-a4-tight');
        normalizePreviewRowHeights();
        choralResetLayout(lbDiv);
        const tightNat=measureNaturalScore();
        if(tightNat)natural=tightNat;
        natural.height=relayoutRowExtras()||natural.height;
        const tightInnerW=Math.max(1,natural.width-24);
        const targetW=Math.min((natural.height*targetContentW)/ch,tightInnerW*rowStretchMax);
        if(ML_JUSTIFY_ROWS&&targetW>tightInnerW+1){
          justifyScoreRowsClear(lbDiv);
          if(s.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:ML_JUSTIFY_ROWS});
          const chTightW=Math.max(targetW,choralMeasureNaturalMaxWidth(lbDiv));
          justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),{targetWidth:chTightW,ratio:STRETCH_RATIO});
          if(hasChoral)choralLayoutExtras(lbDiv,{targetWidth:chTightW});
          const wideNat=measureNaturalScore();
          if(wideNat)natural=wideNat;
          natural.height=relayoutRowExtras(hasChoral?chTightW:0)||natural.height;
        }
        secLabelsRestore(labelMarks);
        natural.height=lbDiv.scrollHeight||natural.height;
        const curInnerW=Math.max(1,natural.width-24);
        const postTargetW=Math.min((natural.height*targetContentW)/ch,tightInnerW*rowStretchMax);
        if(ML_JUSTIFY_ROWS&&postTargetW>curInnerW+2){
          lbDiv.querySelectorAll('[data-sl-pad]').forEach(el=>{
            el.style.paddingTop='';
            el.style.paddingBottom='';
            el.removeAttribute('data-sl-pad');
          });
          justifyScoreRowsClear(lbDiv);
          if(s.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:ML_JUSTIFY_ROWS});
          const chPostW=Math.max(postTargetW,choralMeasureNaturalMaxWidth(lbDiv));
          justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),{targetWidth:chPostW,ratio:STRETCH_RATIO});
          if(hasChoral)choralLayoutExtras(lbDiv,{targetWidth:chPostW});
          const postNat=measureNaturalScore();
          if(postNat)natural=postNat;
          natural.height=relayoutRowExtras(hasChoral?chPostW:0)||natural.height;
          secLabelsRestore(labelMarks);
          natural.height=lbDiv.scrollHeight||natural.height;
        }
      }else{
        resolveStrictLabelCollisions(lbDiv);
        natural.height=lbDiv.scrollHeight||natural.height;
      }

      const innerW=Math.max(1,natural.width-24);
      let scale=Math.min(targetContentW/innerW,ch/natural.height,isShort?SHORT_MAX_SCALE*pScale:Infinity);
      if(!isFinite(scale)||scale<=0)scale=1;

      let offY=headerH2000*pScale;
      if(isShort){
        const unspreadH2000=natural.height*(scale/pScale);
        const slack2000=Math.max(0,availH2000-unspreadH2000);
        const topGap2000=Math.min(54,slack2000*0.06);
        const botGap2000=Math.max(120,Math.min(240,slack2000*0.22));
        const gapBudget2000=Math.max(0,slack2000-topGap2000-botGap2000);
        const maxExtraTotal2000=Math.max(0,rowCount-1)*185;
        const targetH2000=unspreadH2000+Math.min(gapBudget2000,maxExtraTotal2000);
        natural.height=fillScoreHeight(natural.height,targetH2000*pScale/scale);
        offY=(headerH2000+topGap2000)*pScale;
      }else{
        const targetH2000=Math.max(0,availH2000-24);
        if(natural.height*(scale/pScale)<targetH2000){
          natural.height=fillScoreHeight(natural.height,targetH2000*pScale/scale);
        }
      }
      layoutFreeSectionLabels(lbDiv);

      pageEl.style.width=pageW.toFixed(1)+'px';
      pageEl.style.height=pageH.toFixed(1)+'px';
      pageEl.dataset.scoreMode=isShort?'short':'full';
      const offX=(pageW-natural.width*scale)/2;
      lbDiv.style.transformOrigin='left top';
      lbDiv.style.transform='translate('+offX.toFixed(1)+'px,'+offY.toFixed(1)+'px) scale('+scale+')';
      lbDiv.style.width=natural.width+'px';

      if(pageEl){
        applySingleHeaderFoot(pageEl,hdr,lbDiv,pageW,pScale);
      }
      }finally{
        pageEl.classList.remove('is-fitting');
        getScorePages().forEach(p=>{const ic=p.querySelector('.cecp-ink-layer');if(ic)ic.style.display='';});
        if(typeof inkCtl!=='undefined'&&inkCtl)inkCtl.attach();
      }
    }
    if(hasRenderedScore&&(!hasImageScore||panel.classList.contains('open'))){
      renderScore();
      // 初次 renderScore 会重建 lbDiv 内容,把之前挂的墨迹画布抹掉 —— 这里重挂(幂等)。
      // 之前挂在 tools 插入之后是不够的:那时谱还没渲染。
      inkCtl.attach();
    }
    if(window._mlFitCleanup)window._mlFitCleanup();
    const onViewportChange=()=>{if(!isExportingScore)scheduleFitRows();};
    const onPanelTransitionEnd=e=>{
      /* ⚠️ 原来只认 'max-height'。面板改用 interpolate-size 动画 height 之后
         这条就再也不触发了 —— 两个都认。 */
      if(isExportingScore)return;
      if(e.target===panel&&(e.propertyName==='max-height'||e.propertyName==='height')){
        if(panel.classList.contains('open'))finishPanelOpen();
        else{clearTimeout(_fitAfterOpen);_fitAfterOpen=0;panelAnimatingOpen=false;}
      }
    };
    const vv=window.visualViewport;
    /* fitRows 自己就会改变 panelInner 的尺寸，这个观察者会被自己的结果立刻再触发一次，
       于是同一份 230ms 的排版白跑第二遍（实测就是 230+229 两个长任务）。
       刚排完的一小段时间内忽略回调，只放行真正来自外部的尺寸变化（转屏、窗口缩放）。 */
    const fitObs=new ResizeObserver(()=>{
      if(panelAnimatingOpen||isExportingScore)return;
      const width=panelInner.clientWidth;
      if(Math.abs(width-observedWidth)<1)return;
      observedWidth=width;scheduleFitRows();
    });
    fitObs.observe(panelInner);
    panel.addEventListener('transitionend',onPanelTransitionEnd);
    window.addEventListener('resize',onViewportChange,{ passive:true });
    window.addEventListener('orientationchange',onViewportChange,{ passive:true });
    if(vv){
      vv.addEventListener('resize',onViewportChange,{ passive:true });

    }
    if(document.fonts?.status==='loading'){
      document.fonts.ready.then(()=>{
        if(!isExportingScore&&lbDiv.isConnected){lastFitSignature='';scheduleFitRows();}
      }).catch(()=>{});
    }
    window._mlFitObs=fitObs;
    window._mlFitCleanup=()=>{
      staffDisposed=true;staffToken++;staffController?.destroy();clearTimeout(_fitAfterOpen);_fitAfterOpen=0;panelAnimatingOpen=false;
      cancelAnimationFrame(fitRaf);
      fitObs.disconnect();
      panel.removeEventListener('transitionend',onPanelTransitionEnd);
      window.removeEventListener('resize',onViewportChange);
      window.removeEventListener('orientationchange',onViewportChange);
      if(vv){
        vv.removeEventListener('resize',onViewportChange);

      }
    };

    detail.classList.add('open');
    root.classList.add('ml-has-detail-open');
    document.body.classList.add('ml-detail-lock');
    _mpSyncDetailAudio();
    syncDetailHeaderVar();
    detail.scrollTop=0;
    $('ml-detail-dialog')?.scrollTo?.({top:0,left:0});
    fxDetailEnter();
  }

  // Window 的 popstate 监听按注册顺序执行；工具层须先于下层详情接管返回。
  _toolsController=window.CECPMusicTools.create({
    root,
    icon,
    createMetronome,
    stopMetronome:()=>{
      if(_metroOwner?.closest('#ml-tools')) stopMetronome();
    },
    getSong:()=>songs.find(s=>s.id===_activeDetailSongId)||_mpCurrentSong||_mpSongs[_mpIdx]||null,
    chordEngine:()=>window.ChordEngine,
    transposeChord:(definition,semitones,targetKey)=>{
      const key=targetKey?parseKeyName(targetKey):null;
      const useFlat=key?needFlat(key.root,key.suf):definition.useFlat;
      return trKeyName(definition.root,semitones,useFlat)+definition.quality.id+
        (definition.bass?'/'+trKeyName(definition.bass,semitones,useFlat):'');
    }
  });
  _storyController=window.CECPStoryShare.create({
    root,icon,buildShareUrl,
    getFallbackLyrics:song=>_mpExtractPlainLyrics(song),
    async getLyrics(song){
      if(_mpCurrentSong?.id===song.id && _mpLrc.length) return _mpLrc;
      if(!song.lrc) return _mpExtractPlainLyrics(song);
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),6000);
      try{
        const response=await fetch(resolveMediaUrl(song.lrc),{signal:controller.signal});
        if(!response.ok) throw new Error('lyrics');
        const lines=_mpParseLrc(await response.text(),song).filter(line=>line.tx);
        return lines.length?lines:_mpExtractPlainLyrics(song);
      }catch(_){ return _mpExtractPlainLyrics(song); }
      finally{ clearTimeout(timer); }
    }
  });
  _workspaceController=window.CECPMusicWorkspace?.create({
    root,icon,t:uiText,logoSrc:LOGO_SRC,
    getSongs:()=>songs,getCurrentSong:()=>_mpAudio?.src?_mpCurrentSong:null,
    getLyrics:()=>_mpLrc.length?_mpLrc.slice(Math.max(0,_mpLrcIdx),Math.max(0,_mpLrcIdx)+4).map(line=>line.tx):(_mpCurrentSong?_mpExtractPlainLyrics(_mpCurrentSong).slice(0,4).map(line=>line.tx):[]),
    isPlaying:()=>!!(_mpAudio&&!_mpAudio.paused),
    onPlayPause:()=>_mpTogglePlayback('desktop-sidebar'),onOpenSong:song=>openDetail(song),
    onPlayQueue:ids=>{
      const selected=ids.map(id=>songs.find(song=>song.id===id)).filter(hasSongAudio);
      if(!selected.length){showToast(uiText('playlists.noAudio','这个歌单还没有可播放的音频'));return;}
      _mpBind();_mpSongs=selected;_mpQueueOrigin='manual';_mpShufflePlayed.clear();_mpIdx=-1;_mpPlayIdx(0,true);
    },
    onNavigate:handleNav,onCloseDock:()=>setDockSheet('',false),
    onViewPlaylists:()=>{root.dataset.view='playlists';syncNavActive('personal');syncBrowseUrl();mlScroller().scrollTo({top:0,behavior:'smooth'});},
    onToast:showToast
  });
  $('ml-home-playlists')?.addEventListener('click',()=>_workspaceController?.open());
  $('ml-nowbar-sidebar')?.addEventListener('click',event=>{event.stopPropagation();_workspaceController?.toggleNowPlaying();});
  attachSwipeBack();
  attachPullToRefresh();
  fxAttachPressFeedback();
  window.__CECP_MUSICLIB_ENGINE__={
    version:ML_VER,
    getSongs:()=>songs.slice(),
    getQuery:()=>query,
    getPlaybackDiagnostics:_mpPlaybackReport,
    getViewportLayout:()=>_viewportLayout?.getState()||null,
    setQuery(value){
      query=String(value||'').trim();
      const input=$('ml-search');
      if(input) input.value=query;
      render();
    },
    getSourceFilter:()=>sourceFilter,
    setSourceFilter(value){
      sourceFilter=String(value||'全部')||'全部';
      render();
    },
    render,
    renderWorshipPicks,
    openDetail(songOrId,opts={}){
      const song=typeof songOrId==='string' ? songs.find(s=>s.id===songOrId) : songOrId;
      if(song) openDetail(song,opts);
    },
    closeDetail,
    shareSong(songOrId){
      const song=typeof songOrId==='string' ? songs.find(s=>s.id===songOrId) : songOrId;
      if(song) shareSong(song);
    },
    playSong(songOrId,autoplay=true){
      const song=typeof songOrId==='string' ? songs.find(s=>s.id===songOrId) : songOrId;
      if(!song||!hasSongAudio(song)) return;
      if(autoplay) playSongNow(song);
      else{
        const idx=_mpSongs.findIndex(s=>s.id===song.id);
        if(idx>=0) _mpPlayIdx(idx,false);
        else { _mpIdx=-1; _mpLoadAndPlaySong(song,false); }
      }
    },
    playSongNow(songOrId){
      const song=typeof songOrId==='string' ? songs.find(s=>s.id===songOrId) : songOrId;
      if(song) playSongNow(song);
    },
    addSongToPlaylist(songOrId){
      const song=typeof songOrId==='string' ? songs.find(s=>s.id===songOrId) : songOrId;
      if(song) return addSongToPlaylist(song);
    },
    hasSongAudio,
    cardHTML,
    enrichSong
  };
  window.dispatchEvent(new CustomEvent('cecp:musiclib-engine-ready',{detail:window.__CECP_MUSICLIB_ENGINE__}));
  initCoverTints();
  loadSongs();
})();
