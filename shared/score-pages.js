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
