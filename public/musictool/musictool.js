/* ✦ Designed & Built by YuEn © 2025–2026 ✦ */

/* musictool.js — 音乐工具箱*/
(function(){
'use strict';

/* ── 注入 HTML ── */
const root = document.getElementById('music-toolbox');
if(!root) return;

root.innerHTML = `
<!-- HUB -->
<div class="mt-hub" id="mt-hub">
  <div class="mt-hub-title">
    <h1>音 乐 工 具 箱</h1>
    <p>MUSIC TOOLS · 赞美诗工作站</p>
  </div>
  <div class="mt-tool-grid">
    <div class="mt-tool-card c1" id="mt-card-lrc">
      <div class="mt-tool-icon">🎵</div>
      <div class="mt-tool-name">歌词编辑器</div>
      <div class="mt-tool-desc">LRC 时间轴打轴<br>导入 / 导出 .lrc 文件</div>
      <div class="mt-tool-arrow">OPEN →</div>
    </div>
    <div class="mt-tool-card c2" id="mt-card-jf">
      <div class="mt-tool-icon">♩</div>
      <div class="mt-tool-name">简谱编辑器</div>
      <div class="mt-tool-desc">音符输入 · 和弦标注<br>导出 JSON 文件</div>
      <div class="mt-tool-arrow">OPEN →</div>
    </div>
  </div>
</div>

<!-- TOOLVIEW -->
<div class="mt-toolview" id="mt-toolview">
  <div class="mt-topbar">
    <button class="mt-back" id="mt-back">← 返回</button>
    <span class="mt-nav-label">工具箱 /</span>
    <span class="mt-nav-name" id="mt-nav-name"></span>
    <button class="mt-help-btn" id="mt-help-btn" title="使用教程">?</button>
  </div>
  <div class="mt-body">

    <!-- LRC -->
    <div class="mt-panel" id="mt-panel-lrc">
      <audio id="mt-audio"></audio>
      <div class="mt-lrc-top">
        <div class="mt-lrc-progbar" id="mt-progbar">
          <div class="mt-lrc-progfill" id="mt-progfill"></div>
        </div>
        <div class="mt-lrc-controls">
          <span class="mt-lrc-time" id="mt-time">[00:00.00]</span>
          <button class="mt-play-btn" id="mt-playbtn">▶</button>
          <div class="mt-vol-wrap">
            <span class="mt-vol-label">音量</span>
            <input type="range" class="mt-vol-range" id="mt-vol" min="0" max="1" step="0.01" value="1">
          </div>
        </div>
      </div>
      <div class="mt-lrc-body">
        <div class="mt-lrc-left">
          <button class="mt-side-btn" id="mt-btn-music">⬆ 上传音乐</button>
          <input type="file" id="mt-music-file" accept="audio/*" style="display:none">
          <div class="mt-hover-group" id="mt-hg-lyric">
            <button class="mt-side-btn" id="mt-btn-lyric">⬆ 上传歌词</button>
            <input type="file" id="mt-lyric-file" accept=".lrc" style="display:none">
            <div class="mt-sub-btns">
              <button class="mt-side-btn mt-sub-btn" id="mt-btn-txt">📄 上传文本</button>
              <input type="file" id="mt-txt-file" accept=".txt" style="display:none">
              <button class="mt-side-btn mt-sub-btn" id="mt-btn-find">🔍 查找歌词</button>
            </div>
          </div>
          <button class="mt-side-btn" id="mt-btn-create">📄 创建歌词</button>
          <div class="mt-hover-group" id="mt-hg-dl">
            <button class="mt-side-btn" id="mt-btn-dl">⬇ 下载歌词</button>
            <div class="mt-sub-btns">
              <button class="mt-side-btn mt-sub-btn" id="mt-btn-dl-twin">⬇ 下载双语LRC</button>
            </div>
          </div>
        </div>
        <div class="mt-lrc-center" id="mt-lrc-center">
          <div class="mt-info-row">
            <div class="mt-info-dot"></div>
            <button class="mt-info-btn" id="mt-btn-info">add info</button>
          </div>
          <div id="mt-lines"></div>
        </div>
        <div class="mt-lrc-right">
          <div>
            <span class="mt-r-label">偏移</span>
            <div class="mt-offset-row">
              <input type="number" class="mt-offset-inp" id="mt-offset" value="0" step="0.1">
              <span class="mt-offset-unit">s</span>
            </div>
            <button class="mt-apply-btn" id="mt-btn-offset">应用偏移</button>
          </div>
          <div>
            <span class="mt-r-label">同步滚动</span>
            <div class="mt-toggle-row">
              <div class="mt-toggle on" id="mt-toggle"></div>
              <span class="mt-toggle-lbl" id="mt-toggle-lbl">开</span>
            </div>
          </div>
          <button class="mt-add-end-btn" id="mt-btn-addend">+ 新增歌词</button>
        </div>
      </div>
    </div>

    <!-- 简谱 iframe -->
    <div class="mt-panel mt-panel-jf" id="mt-panel-jf">
      <iframe id="mt-jf-iframe" src="" title="简谱编辑器"></iframe>
    </div>
  </div>
</div>

<!-- Modal: info -->
<div class="mt-modal-overlay" id="mt-modal-info">
  <div class="mt-modal-box">
    <div class="mt-modal-title">Add Info · 歌曲信息</div>
    <div class="mt-modal-row"><label>歌手 Artist</label><input class="mt-modal-inp" id="mt-meta-ar" placeholder="赞美之泉"></div>
    <div class="mt-modal-row"><label>歌名 Title</label><input class="mt-modal-inp" id="mt-meta-ti" placeholder="展开清晨的翅膀"></div>
    <div class="mt-modal-row"><label>专辑 Album</label><input class="mt-modal-inp" id="mt-meta-al"></div>
    <div class="mt-modal-row"><label>制作 By</label><input class="mt-modal-inp" id="mt-meta-by"></div>
    <div class="mt-modal-footer">
      <button class="mt-modal-ok" id="mt-info-ok">确定</button>
      <button class="mt-modal-cancel" id="mt-info-cancel">取消</button>
    </div>
  </div>
</div>

<!-- Modal: create -->
<div class="mt-modal-overlay" id="mt-modal-create">
  <div class="mt-modal-box">
    <div class="mt-modal-title">创建歌词 · 每行一句</div>
    <div class="mt-modal-warn">⚠️ 这会删除当前所有歌词，确认继续吗？</div>
    <textarea class="mt-modal-ta" id="mt-create-ta" placeholder="第一行歌词&#10;第二行歌词&#10;第三行歌词"></textarea>
    <div class="mt-modal-footer">
      <button class="mt-modal-ok" id="mt-create-ok">创建</button>
      <button class="mt-modal-cancel" id="mt-create-cancel">取消</button>
    </div>
  </div>
</div>

<div class="mt-modal-overlay" id="mt-modal-txt">
  <div class="mt-modal-box">
    <div class="mt-modal-title">上传文本 · 粘贴歌词</div>
    <textarea class="mt-modal-ta" id="mt-txt-ta" placeholder="粘贴纯文本歌词，每行一句&#10;（不需要时间戳）"></textarea>
    <div class="mt-modal-footer">
      <button class="mt-modal-ok" id="mt-txt-ok">导入</button>
      <button class="mt-modal-cancel" id="mt-txt-cancel">取消</button>
    </div>
  </div>
</div>

<!-- 教程弹窗 -->
<div class="mt-tut-overlay" id="mt-tut">
  <div class="mt-tut-box">
    <button class="mt-tut-close" id="mt-tut-close">✕</button>
    <div class="mt-tut-icon" id="mt-tut-icon">🎵</div>
    <div class="mt-tut-step-label" id="mt-tut-step-label">步骤 1 / 4</div>
    <div class="mt-tut-title" id="mt-tut-title"></div>
    <div class="mt-tut-desc" id="mt-tut-desc"></div>
    <div class="mt-tut-items" id="mt-tut-items"></div>
    <div class="mt-tut-footer">
      <div class="mt-tut-dots" id="mt-tut-dots"></div>
      <div class="mt-tut-btns">
        <button class="mt-tut-nevershow" id="mt-tut-atlas" style="display:none;">📖 记号图鉴</button>
        <button class="mt-tut-nevershow" id="mt-tut-never">以后不再显示</button>
        <button class="mt-tut-skip" id="mt-tut-skip">跳过</button>
        <button class="mt-tut-next" id="mt-tut-next">下一步 →</button>
      </div>
    </div>
  </div>
</div>
`;

/* ── 路由 ── */
const hub      = $('mt-hub');
const toolview = $('mt-toolview');
const navName  = $('mt-nav-name');
const panels   = { lrc: $('mt-panel-lrc'), jf: $('mt-panel-jf') };

function $(id){ return document.getElementById(id); }

const jianpuHTML = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>简谱编辑器</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600&family=Noto+Serif+SC:wght@400;700&family=DM+Mono:wght@400;500&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>
:root{
  --bg:#0e0e10;--panel:#18181c;--panel2:#222228;
  --border:rgba(255,255,255,0.07);--border2:rgba(255,255,255,0.14);
  --ink:rgba(255,255,255,0.88);--ink2:rgba(255,255,255,0.44);--ink3:rgba(255,255,255,0.18);
  --accent:#7c6af7;--accent2:#a89af9;--red:#f27c6a;--green:#6af2a8;--sel:#f0c040;
  /* 歌词分行配色：第 1 行主色，第 2/3/4 行蓝/绿/紫区分（暗底用提亮版） */
  --ly2:#7FB0FF;--ly3:#52C994;--ly4:#C88FEC;--lyric-extra-lightness:73%;
  color-scheme:dark;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:
  radial-gradient(circle at top right,rgba(124,106,247,0.12),transparent 28%),
  radial-gradient(circle at bottom left,rgba(240,192,64,0.08),transparent 26%),
  var(--bg);
color:var(--ink);font-family:'Space Mono',monospace;height:100vh;overflow:hidden;display:flex;flex-direction:column;}

.topbar{padding:8px 14px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;flex-shrink:0;background:rgba(24,24,28,0.9);backdrop-filter:blur(12px);}
.strict-toggle{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--ink2);cursor:pointer;user-select:none;padding:4px 8px;border-radius:6px;border:1px solid var(--border2);background:var(--panel2);white-space:nowrap;}
.strict-toggle input{cursor:pointer;margin:0;}
.strict-toggle:has(input:checked){color:var(--accent);border-color:var(--accent);background:rgba(124,106,247,0.12);}
.strict-toggle:has(input:disabled){opacity:0.55;cursor:not-allowed;}
.strict-toggle:has(input:disabled) input{cursor:not-allowed;}
.dot{width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 8px var(--accent);}
.topbar-title{font-size:11px;letter-spacing:2px;text-transform:uppercase;color:var(--ink2);}
.topbar-title span{color:var(--accent2);}
.topbar-tabs{display:flex;gap:6px;margin-left:auto;flex-wrap:wrap;justify-content:flex-end;}
.top-tab{padding:5px 12px;font-size:10px;letter-spacing:1.3px;text-transform:uppercase;cursor:pointer;border:1px solid var(--border);border-radius:5px;background:transparent;color:var(--ink2);font-family:'Space Mono',monospace;transition:.12s;}
.top-tab.on{background:var(--accent);color:#fff;border-color:var(--accent);}

/* ── PPT 风格上方功能栏（Ribbon） ── */
.ribbon-shell{flex-shrink:0;background:rgba(22,22,27,0.96);border-bottom:1px solid var(--border2);backdrop-filter:blur(12px);z-index:5;}
.ribbon-head{display:flex;align-items:center;gap:4px;padding:4px 14px 0;border-bottom:1px solid var(--border);}
.rb-tab{padding:5px 12px 6px;font-size:10px;font-weight:700;letter-spacing:0.6px;color:var(--ink2);background:transparent;border:1px solid transparent;border-bottom:none;border-radius:6px 6px 0 0;cursor:pointer;font-family:'Space Mono',monospace;transition:all .12s;white-space:nowrap;}
.rb-tab:hover{color:var(--ink);background:rgba(255,255,255,0.03);}
.rb-tab.on{color:var(--ink);background:var(--panel2);border-color:var(--border2);margin-bottom:-1px;position:relative;z-index:1;}
.rb-head-right{margin-left:auto;display:flex;align-items:center;gap:6px;padding-bottom:3px;}
.rb-mini-btn{padding:3px 8px;border-radius:5px;border:1px solid var(--border);background:transparent;color:var(--ink2);font-family:'Space Mono',monospace;font-size:9px;cursor:pointer;transition:all .12s;white-space:nowrap;}
.rb-mini-btn:hover{border-color:var(--accent2);color:var(--ink);}
.rb-mini-btn.on{background:rgba(124,106,247,0.16);border-color:var(--accent);color:var(--accent2);}
.ribbon-body{padding:6px 14px 7px;background:var(--panel2);overflow-x:auto;overflow-y:hidden;}
.ribbon-shell.collapsed .ribbon-body{display:none;}
.ribbon-panel{display:none;align-items:stretch;gap:10px;flex-wrap:nowrap;}
.ribbon-panel.on{display:flex;}
.rb-group{display:flex;flex-direction:column;justify-content:space-between;gap:4px;padding-right:10px;border-right:1px solid var(--border);flex-shrink:0;}
.rb-group:last-child{padding-right:0;border-right:none;}
.rb-group-rows{display:flex;flex-direction:column;gap:4px;}
.rb-group-row{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;}
.rb-group-lbl{font-size:8px;letter-spacing:1.1px;color:var(--ink3);text-align:center;user-select:none;line-height:1.1;padding-top:1px;}
.rb-sep{display:inline-block;width:1px;height:18px;background:var(--border2);margin:0 2px;flex-shrink:0;}
.rb-numpad{display:grid;grid-template-columns:repeat(4,34px);gap:4px;}
.rb-numpad .kbd-btn{font-size:13px;font-weight:700;padding:5px 0;min-width:0;width:34px;color:var(--ink);}
.rb-numpad .kbd-btn.rb-zero{font-size:10px;}
.ribbon-panel .kbd-btn{padding:5px 7px;font-size:10px;min-width:26px;}
.ribbon-panel .shortcut,.rb-tab .shortcut{display:inline-block;margin-top:0;margin-left:3px;font-size:7px;opacity:0.48;}
.rb-hints{display:none;margin-top:6px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;background:rgba(255,255,255,0.03);}
#ribbonHints:not(.on){display:none;}
.rb-hints.on{display:flex;}
.rb-dual-grid{display:flex;align-items:stretch;gap:10px;flex-wrap:nowrap;}
.rb-dual-col{display:flex;flex-direction:column;gap:4px;padding-right:10px;border-right:1px solid var(--border);flex-shrink:0;}
.rb-dual-col:last-child{padding-right:0;border-right:none;}
.rb-dual-col .dual-row-top{gap:4px;}
.rb-dual-col .dual-inp{width:96px;flex:0 1 96px;padding:4px 6px;font-size:11px;}
.rb-dual-col .dual-clear{padding:4px 7px;font-size:9px;}
.rb-dual-col .dual-picks{display:flex;gap:3px;flex-wrap:nowrap;}
.rb-dual-col .dual-pick{padding:4px 6px;min-width:22px;font-size:9px;}
.rb-dual-col .dual-tools{padding-top:0;gap:4px;}
.rb-dual-col .dual-tool{padding:4px 7px;font-size:9px;}
.rb-dual-col .dual-actions{display:flex;gap:5px;}
.rb-dual-col .dual-action{padding:4px 9px;font-size:9px;}

/* 左右布局：预览（top-area）在左，编辑区（bottom-area > seg-pane）全高在右；中间分隔条可拖动改比例 */
.work-wrap{flex:1;min-height:0;display:flex;flex-direction:row;overflow:hidden;}
.work-right{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;}
.top-area{flex:0 0 auto;width:var(--split-x,50%);min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:10px 12px 12px;position:relative;}
.top-panel{flex:1;overflow-y:auto;overflow-x:hidden;padding:18px;border:1px solid var(--border);border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01));display:none;position:relative;box-shadow:0 18px 40px rgba(0,0,0,0.24);}
.top-panel.on{display:block;}

/* 左右对调：预览换到右边 */
.work-wrap.swap .top-area{order:3;}
.work-wrap.swap .split-x{order:2;}
.work-wrap.swap .work-right{order:1;}

/* 预览拖动把手：抓住它拖到另一侧即可换边 */
.preview-grip{position:absolute;top:16px;left:18px;z-index:5;display:inline-flex;align-items:center;gap:5px;padding:4px 9px;font-size:10px;letter-spacing:1px;color:var(--ink2);background:var(--panel2);border:1px solid var(--border2);border-radius:8px;cursor:grab;touch-action:none;user-select:none;opacity:.6;transition:opacity .12s,color .12s,border-color .12s;}
.preview-grip:hover{opacity:1;color:var(--accent);border-color:var(--accent);}
.preview-grip:active{cursor:grabbing;opacity:1;}
.work-wrap.moving .top-area{outline:2px dashed var(--accent);outline-offset:-3px;}
.work-wrap.moving .top-panel{pointer-events:none;}
body.mt-moving,body.mt-moving *{user-select:none !important;cursor:grabbing !important;}

/* 竖向分隔条（预览 ↔ 编辑区），拖动改左右比例 */
.split-x{flex:0 0 10px;align-self:stretch;position:relative;cursor:col-resize;touch-action:none;background:transparent;z-index:3;}
.split-x::before{content:"";position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);width:2px;border-radius:2px;background:var(--border2);transition:background .12s,width .12s;}
.split-x:hover::before,.split-x.on::before{background:var(--accent);width:3px;}

/* 右侧整栏全高留给打谱格 */
.bottom-area{flex:1;min-height:0;display:flex;flex-direction:column;padding:10px 12px 12px;}
.seg-pane{flex:1;min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column;border:1px solid var(--border);border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015));box-shadow:0 18px 40px rgba(0,0,0,0.2);}
.seg-pane-inner{padding:12px;flex:1;overflow-y:auto;}
.sec-block{border:1px solid var(--border);border-radius:12px;margin-bottom:10px;overflow:hidden;background:rgba(255,255,255,0.02);}
.sec-head{display:flex;align-items:center;gap:6px;padding:9px 12px;background:rgba(34,34,40,0.92);border-bottom:1px solid var(--border);}
.sec-name-input{background:transparent;border:none;color:var(--ink);font-family:'Space Mono',monospace;font-size:13px;font-weight:700;outline:none;flex:1;}
.sec-btn{font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid var(--border2);background:transparent;color:var(--ink2);cursor:pointer;font-family:'Space Mono',monospace;}
.sec-btn:hover{background:var(--border);color:var(--ink);}
.sec-btn.del{color:var(--red);}
.row-block{border-bottom:1px solid var(--border);padding:8px 12px;}
.row-block:last-child{border-bottom:none;}
.row-meta{display:flex;align-items:center;gap:6px;margin-bottom:4px;}
.row-idx{font-size:8px;color:var(--ink3);}
.bold-toggle{display:flex;align-items:center;gap:3px;font-size:9px;color:var(--ink2);cursor:pointer;}
.bold-toggle input{accent-color:var(--accent);}
.row-del{margin-left:auto;background:none;border:none;color:var(--ink3);cursor:pointer;font-size:11px;}
.row-del:hover{color:var(--red);}
.row-barno-inp{width:46px;background:var(--panel2);border:1px solid var(--border);border-radius:3px;color:var(--ink2);font-family:'Space Mono',monospace;font-size:9px;padding:1px 4px;outline:none;}
.row-barno-inp:focus{border-color:var(--accent);color:var(--ink);}
.part-parity-pill{font-size:9px;padding:1px 6px;border-radius:999px;font-family:'Space Mono',monospace;white-space:nowrap;}
.part-parity-pill.ok{background:rgba(106,242,168,0.12);color:var(--green);border:1px solid rgba(106,242,168,0.3);}
.part-parity-pill.warn{background:rgba(240,192,64,0.14);color:var(--gold);border:1px solid rgba(240,192,64,0.35);}
.part-track{margin-top:6px;padding:5px 6px 6px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.015);}
.part-track-head{display:flex;align-items:center;gap:6px;margin-bottom:4px;}
.part-name-inp{width:64px;background:var(--panel2);border:1px solid var(--border2);border-radius:4px;color:var(--accent2);font-family:'Space Mono',monospace;font-size:11px;font-weight:700;padding:2px 5px;outline:none;}
.part-name-inp:focus{border-color:var(--accent);}
.part-group-sel{background:var(--panel2);border:1px solid var(--border);border-radius:4px;color:var(--ink2);font-family:'Space Mono',monospace;font-size:10px;padding:2px 5px;outline:none;cursor:pointer;}
.part-group-sel:focus{border-color:var(--accent);color:var(--ink);}
.btn-affix-tog.has-val{color:var(--green);border-color:rgba(106,242,168,0.35);background:rgba(106,242,168,0.08);}
.lyric-affix-box{margin:3px 0 6px;padding:5px 7px;border:1px solid var(--border);border-radius:5px;background:rgba(255,255,255,0.025);display:flex;flex-direction:column;gap:4px;}
.affix-row{display:flex;align-items:center;gap:5px;}
.affix-idx{width:40px;font-size:9px;color:var(--ink3);font-family:'Space Mono',monospace;flex-shrink:0;}
.affix-inp{flex:1;min-width:0;background:var(--panel2);border:1px solid var(--border);border-radius:3px;color:var(--ink);font-size:11px;padding:2px 5px;outline:none;}
.affix-inp:focus{border-color:var(--accent);}
.dual-paren-btn{color:var(--accent2);border-color:rgba(124,106,247,0.35);font-weight:700;}
.tok-dual-paren{padding:2px 5px;border-radius:4px;border:1px solid rgba(124,106,247,0.35);background:var(--panel2);color:var(--accent2);cursor:pointer;font-family:'Space Mono',monospace;font-size:10px;font-weight:700;line-height:1.1;}
.tok-dual-paren:hover{border-color:var(--accent);color:var(--ink);}

.seg-table{width:100%;border-collapse:collapse;}
.seg-table th{font-size:9px;color:var(--ink3);padding:2px 3px;text-align:left;letter-spacing:1px;border-bottom:1px solid var(--border);}
.seg-table td{padding:1px 2px;vertical-align:middle;}
.seg-table input{background:var(--panel2);border:1px solid var(--border);border-radius:3px;color:var(--ink);font-family:'Space Mono',monospace;font-size:12px;padding:3px 5px;outline:none;transition:border-color .12s;width:100%;}
.seg-table input:focus{border-color:var(--accent);}
.inp-chord{max-width:62px;}
.inp-lyric{max-width:80px;}
.btn-del-seg{background:none;border:none;color:var(--ink3);cursor:pointer;font-size:11px;}
.btn-del-seg:hover{color:var(--red);}
.btn-ins-sp{background:none;border:1px solid var(--border);border-radius:3px;color:var(--ink3);cursor:pointer;font-size:8px;font-family:'Space Mono',monospace;padding:1px 3px;line-height:1.4;flex:none;}
.btn-ins-sp:hover{color:var(--accent2);border-color:var(--accent2);}
.drag-handle{cursor:grab;color:var(--ink3);font-size:11px;padding:0 2px;user-select:none;}
.drag-handle:hover{color:var(--ink2);}
.seg-row{transition:opacity .15s;}
.seg-row.dragging{opacity:0.35;}
.seg-row.drag-over{border-left:2px solid var(--accent);}
.btn-add-seg{font-size:9px;color:var(--accent2);background:none;border:none;cursor:pointer;margin-top:4px;font-family:'Space Mono',monospace;}
.add-row-btn{width:100%;padding:5px;border-radius:5px;border:1px dashed rgba(106,242,168,0.3);background:transparent;font-family:'Space Mono',monospace;font-size:9px;color:var(--green);cursor:pointer;margin-top:5px;}
.add-row-btn:hover{background:rgba(106,242,168,0.06);border-color:var(--green);}
.add-sec-btn{width:calc(100% - 24px);padding:9px 10px;border-radius:10px;border:1px dashed var(--border2);background:rgba(255,255,255,0.01);font-family:'Space Mono',monospace;font-size:10px;color:var(--accent2);cursor:pointer;margin:0 12px 10px;display:block;}
.add-sec-btn:hover{border-color:var(--accent);background:rgba(124,106,247,0.08);}

/* ── 状态栏 ── */
.mid-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:5px 14px;background:rgba(28,28,34,0.92);border-bottom:1px solid var(--border);flex-shrink:0;backdrop-filter:blur(10px);}
.mid-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);font-size:9px;color:var(--ink3);line-height:1;}
.mid-pill strong{color:var(--ink);font-size:9px;font-weight:700;}
.mid-pill.accent strong{color:var(--accent2);}
.mid-pill.warn strong{color:var(--sel);}
.mid-pill.active{background:rgba(106,242,168,0.12);border-color:rgba(106,242,168,0.35);color:rgba(255,255,255,0.72);}
.mid-pill.active strong{color:var(--green);}
.mid-pill.featured{background:rgba(124,106,247,0.12);border-color:rgba(124,106,247,0.28);}
.mid-pill.featured strong{color:#d6cdfd;}
.mid-loc{font-size:9px;color:var(--ink2);}
.mid-sel{font-size:9px;color:var(--sel);}
.mid-tip{font-size:9px;color:var(--ink3);}

/* ── 右：键盘 ── */
.kbd-pane{min-width:0;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--border);border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.015));box-shadow:0 18px 40px rgba(0,0,0,0.2);}
.kbd-pane::-webkit-scrollbar,.seg-pane-inner::-webkit-scrollbar,.top-panel::-webkit-scrollbar{width:8px;height:8px;}
.kbd-pane::-webkit-scrollbar-thumb,.seg-pane-inner::-webkit-scrollbar-thumb,.top-panel::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.12);border-radius:999px;}
.kbd-toolbar,.kbd-main,.kbd-actions,.kbd-hintline{border:1px solid var(--border);border-radius:12px;background:rgba(255,255,255,0.025);}
.kbd-toolbar{display:grid;grid-template-columns:1.2fr 1.5fr .9fr;gap:10px;padding:10px;}
.kbd-main{display:grid;grid-template-columns:148px 1fr;gap:10px;padding:10px;}
.kbd-note-panel,.kbd-func-panel{min-width:0;}
.kbd-func-panel{display:flex;flex-direction:column;gap:10px;}
.kbd-group{padding-bottom:2px;}
.kbd-actions{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;padding:10px;}
.kbd-hintline{display:flex;flex-wrap:wrap;gap:8px;padding:8px 10px;font-size:9px;color:var(--ink2);}
.kbd-hintline span{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:999px;background:rgba(255,255,255,0.04);}
.kbd-hintline kbd{font-family:'Space Mono',monospace;font-size:9px;color:var(--ink);background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12);border-radius:5px;padding:2px 6px;}
.kbd-label{font-size:8px;letter-spacing:1.6px;text-transform:uppercase;color:var(--ink3);margin-bottom:4px;}
.kbd-row{display:flex;gap:4px;flex-wrap:wrap;}
.kbd-btn{font-family:'Space Mono',monospace;font-size:11px;padding:6px 8px;border-radius:5px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink2);cursor:pointer;transition:all .1s;min-width:28px;text-align:center;line-height:1;}
.shortcut{font-size:7px;opacity:0.42;display:block;margin-top:2px;}
.numpad{display:grid;grid-template-columns:repeat(3,40px);gap:4px;}
.numpad .kbd-btn{font-size:15px;font-weight:700;padding:8px 0;width:40px;color:var(--ink);min-width:0;}
.kbd-btn.zero{font-size:13px;font-weight:700;color:var(--ink);width:100%;margin-top:4px;padding:8px 0;}
.kbd-func-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.dual-builder{border:1px solid var(--border);border-radius:12px;background:rgba(255,255,255,0.025);padding:10px;display:flex;flex-direction:column;gap:8px;}
.dual-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:9px;letter-spacing:1.3px;text-transform:uppercase;color:var(--ink3);}
.dual-head strong{color:var(--ink2);font-weight:700;font-size:10px;letter-spacing:0;text-transform:none;}
.dual-row{display:flex;flex-direction:column;gap:5px;}
.dual-row-top{display:flex;align-items:center;gap:6px;}
.dual-row-tag{width:30px;font-size:9px;color:var(--ink3);font-family:'Space Mono',monospace;flex-shrink:0;}
.dual-inp{flex:1;background:var(--panel2);border:1px solid var(--border);border-radius:6px;color:var(--ink);font-family:'Space Mono',monospace;font-size:12px;padding:6px 8px;outline:none;}
.dual-inp:focus{border-color:var(--accent);}
.dual-clear{padding:6px 8px;border-radius:6px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink2);cursor:pointer;font-size:10px;font-family:'Space Mono',monospace;}
.dual-clear:hover{color:var(--ink);border-color:var(--accent2);}
.dual-picks{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;}
.dual-pick{padding:5px 0;border-radius:5px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink2);cursor:pointer;font-family:'Space Mono',monospace;font-size:10px;line-height:1;}
.dual-pick:hover{border-color:var(--accent);color:var(--ink);}
.dual-pick.wide{grid-column:span 2;}
.dual-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding-top:2px;}
.dual-tool{padding:6px 9px;border-radius:6px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink2);cursor:pointer;font-family:'Space Mono',monospace;font-size:10px;line-height:1;}
.dual-tool.on{background:var(--accent);border-color:var(--accent);color:#fff;}
.dual-tool:hover{color:var(--ink);}
.dual-preview{font-size:10px;color:var(--ink2);font-family:'Space Mono',monospace;display:flex;align-items:center;gap:6px;}
.dual-preview code{font-size:12px;color:var(--ink);background:var(--panel2);border:1px solid var(--border);border-radius:6px;padding:3px 6px;}
.dual-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
.dual-action{padding:8px;border-radius:6px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;letter-spacing:.4px;}
.dual-action.main{background:var(--accent2);border-color:var(--accent2);color:#fff;}
.dual-action:hover{opacity:.9;}

/* ── 跨格子房子线（preview 层） ── */
.prev-volta{display:inline-flex;align-items:flex-end;position:relative;}
.prev-volta::before{content:'';position:absolute;top:calc(var(--volta-top,2px) - var(--volta-rail,0px));left:var(--volta-left,0px);right:var(--volta-right,0px);height:10px;border-top:1.5px solid var(--accent2);border-left:1.5px solid var(--accent2);pointer-events:none;box-sizing:border-box;}
.prev-volta.closed::before{border-right:1.5px solid var(--accent2);}
.prev-volta[data-joined="1"]::before,.jp-volta[data-joined="1"]::before{border-left:0;}
.prev-volta::after{content:attr(data-v);position:absolute;top:calc(var(--volta-top,2px) + 1px - var(--volta-rail,0px));left:calc(var(--volta-left,0px) + 3px);font-size:8px;color:var(--accent2);pointer-events:none;font-family:'Space Mono',monospace;}
:is(.prev-volta,.jp-volta)[data-verse]:not([data-volta-multi="1"]) .p-lyric:not(.p-lyric2):not(.p-lyric3):not(.p-lyric4):not(.p-lyric-extra){color:var(--volta-ink) !important;}

/* 状态栏 */
/* ── 输入状态栏（总音符/八度/时值/附点/段落/房子线） ── */
.kbd-istate{display:flex;align-items:center;flex-wrap:wrap;gap:0;padding:4px 8px;background:var(--bg);border-radius:5px;border:1px solid var(--border);margin-bottom:5px;min-height:24px;font-family:'Space Mono',monospace;}
.kbd-istate-item{font-size:10px;color:var(--ink3);white-space:nowrap;padding:0 7px 0 0;}
.kbd-istate-item span{color:var(--ink2);}
.kbd-istate-item.hi span{color:var(--accent2);}

.kbd-status{display:flex;align-items:center;gap:6px;padding:5px 8px;background:var(--panel2);border-radius:5px;border:1px solid var(--border);margin-bottom:8px;min-height:28px;}
.kbd-status-loc{font-size:9px;color:var(--ink2);white-space:nowrap;}
.kbd-status-sel{font-size:9px;color:var(--sel);margin-left:4px;white-space:nowrap;}
.kbd-status-tip{font-size:8px;color:var(--ink3);margin-left:auto;}

/* ── 房子线（token 式，和连音线一样） ── */
.jp-volta{display:inline-flex;align-items:flex-end;position:relative;padding-top:0;}
.jp-volta::before{content:'';position:absolute;top:var(--jp-volta-top,3px);left:var(--volta-left,0px);right:var(--volta-right,0px);height:10px;border-top:1.5px solid var(--accent2);border-left:1.5px solid var(--accent2);pointer-events:none;box-sizing:border-box;}
.jp-volta.v-close::before{border-right:1.5px solid var(--accent2);}
.jp-volta::after{content:attr(data-v);position:absolute;top:calc(var(--jp-volta-top,3px) + 1px);left:calc(var(--volta-left,0px) + 3px);font-size:10px;line-height:1;color:var(--accent2);pointer-events:none;font-family:'Space Mono',monospace;}

.kbd-label{font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--ink3);margin-bottom:4px;}
/* 导航记号是独立一个 .kbd-group，靠 .kbd-func-grid 的两列网格自然落到右列
   （即「临时记号」正下方、「小节线·反复」右边）。不要再在格子里套第二层分栏。 */
.kbd-row{display:flex;gap:4px;flex-wrap:wrap;}
.kbd-btn{font-family:'Space Mono',monospace;font-size:12px;padding:7px 10px;border-radius:5px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink2);cursor:pointer;transition:all .1s;min-width:30px;text-align:center;line-height:1;}
.kbd-btn:hover{background:var(--panel);color:var(--ink);border-color:var(--accent);}
.kbd-btn.on{background:var(--accent);color:#fff;border-color:var(--accent);box-shadow:0 0 8px rgba(124,106,247,0.4);}
.kbd-btn.action{color:var(--red);border-color:rgba(242,124,106,0.25);}
.kbd-btn.action:hover{background:rgba(242,124,106,0.1);}
.kbd-btn.slur-btn{color:var(--green);border-color:rgba(106,242,168,0.25);}
.kbd-btn.slur-btn:hover{background:rgba(106,242,168,0.08);}
.kbd-btn.slur-btn.on{background:var(--green);color:#000;border-color:var(--green);}
.tie-span-control{display:inline-flex;align-items:stretch;gap:4px;flex-wrap:wrap;max-width:100%;}
.tie-span-picker{display:inline-flex;align-items:center;gap:4px;font-size:10px;color:var(--ink2);white-space:nowrap;}
.tie-span-input{width:48px;min-width:0;box-sizing:border-box;padding:6px 4px;border:1px solid var(--border2);border-radius:5px;background:var(--panel2);color:var(--ink);font:inherit;text-align:center;}
.tie-span-input:focus{outline:1px solid var(--accent);border-color:var(--accent);}
.tie-span-input:invalid{border-color:var(--red);}
.tie-span-hint{font-size:9px;color:var(--ink3);line-height:1.6;margin-top:5px;}
.shortcut{font-size:7px;opacity:0.4;display:block;margin-top:1px;}

/* 九宫格 */
.numpad{display:grid;grid-template-columns:repeat(3,44px);gap:4px;}
.numpad .kbd-btn{font-size:16px;font-weight:700;padding:9px 0;width:44px;color:var(--ink);min-width:0;}
.numpad .kbd-btn:hover{color:var(--accent2);}
.kbd-btn.zero{font-size:14px;font-weight:700;color:var(--ink);width:100%;margin-top:4px;}

/* ── token 格子 ── */
.tok-field{background:var(--panel2);border:1px solid var(--border);border-radius:3px;color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;padding:2px 4px;min-height:22px;display:flex;flex-wrap:wrap;gap:2px;align-items:center;cursor:pointer;width:100%;box-sizing:border-box;}
.tok-field.n-active{border-color:var(--accent);}
.tok-chip{padding:1px 4px;border-radius:2px;cursor:pointer;white-space:nowrap;user-select:none;}
.tok-chip:hover{background:var(--border2);}
/* 选中 = 黄色高亮 */
.tok-chip.sel{background:var(--sel);color:#000;}
/* 插入游标：在选中起点前显示绿竖线 */
.tok-chip.cursor{border-left:2px solid var(--green);}
.tok-chip.sel.cursor{border-left:2px solid #000;}
/* 末尾游标 */
.tok-end{color:var(--ink3);cursor:pointer;font-size:8px;padding:1px 3px;user-select:none;}
.tok-end.cursor{color:var(--green);}
.tok-dual-inline{display:none;align-items:center;gap:4px;margin-top:3px;}
.tok-dual-inline.on{display:flex;}
.tok-dual-inline .lbl{font-size:8px;color:var(--ink3);font-family:'Space Mono',monospace;white-space:nowrap;}
.tok-dual-inline .slash{font-size:10px;color:var(--ink3);}
.tok-dual-inline .in{width:36px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;padding:3px 4px;outline:none;}
.tok-dual-inline .in:focus{border-color:var(--accent);}
.tok-dual-inline .btn{padding:4px 6px;border-radius:4px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink2);font-family:'Space Mono',monospace;font-size:9px;cursor:pointer;line-height:1;}
.tok-dual-inline .btn:hover{border-color:var(--accent2);color:var(--ink);}
.tok-meta-inline{display:flex;align-items:center;gap:4px;margin-top:4px;flex-wrap:wrap;}
.tok-meta-inline .lbl{font-size:8px;color:var(--ink3);font-family:'Space Mono',monospace;white-space:nowrap;}
.tok-meta-inline .in{width:58px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;padding:3px 4px;outline:none;}
.tok-meta-inline .in:focus{border-color:var(--accent);}

/* ── 导入弹窗 ── */
.import-overlay{display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);align-items:center;justify-content:center;}
.import-overlay.open{display:flex;}
.import-box{background:var(--panel);border:1px solid var(--border2);border-radius:14px;padding:18px;width:520px;max-width:95vw;}
.import-box textarea{width:100%;height:180px;background:var(--bg);border:1px solid var(--border2);border-radius:6px;color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;padding:8px;resize:vertical;outline:none;line-height:1.6;}
.import-box textarea:focus{border-color:var(--accent);}
.import-btns{display:flex;gap:8px;margin-top:10px;}
.import-ok{flex:1;padding:8px;border-radius:6px;border:none;background:var(--accent);color:#fff;font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;letter-spacing:1px;}
.import-ok:hover{opacity:.85;}
.import-cancel{padding:8px 16px;border-radius:6px;border:1px solid var(--border2);background:transparent;color:var(--ink2);font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;}
.import-label{font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--ink3);margin-bottom:8px;}
.import-err{font-size:9px;color:var(--red);margin-top:6px;min-height:14px;}

.code-box{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:12px;font-size:10px;color:var(--ink2);white-space:pre;overflow-x:auto;max-height:100%;line-height:1.8;}
.copy-btn{margin-top:8px;width:100%;padding:8px;border-radius:6px;border:1px solid var(--border2);background:var(--panel2);color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;letter-spacing:1px;}
.copy-btn:hover{background:var(--accent);border-color:var(--accent);}



/* 编辑器 A4 纸张容器：与 musiclib 详情页「移调面板 A4 纸」同款排版与比例 */
#previewWrap{
  width:100%;
  max-width:780px;
  margin:0 auto;
  padding:8px 0;
  min-height:200px;
  position:relative;
}

/* 预览 */
.prev-inner{position:relative;}
.prev-sec,.sw-lsec{margin-bottom:20px;}
.prev-sec:last-child,.sw-lsec:last-child,.sw-lsec:not(:has(~ .sw-lsec)){margin-bottom:0;}
.prev-sec-name,.sw-lsec-name{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:1.8px;text-transform:uppercase;color:var(--ink3);margin-bottom:10px;display:flex;align-items:center;gap:8px;}
.prev-sec-name::after,.sw-lsec-name::after{content:'';flex:1;height:1px;background:var(--border);}
.sw-lline{position:relative;margin-bottom:12px;}
.sw-lline:last-child{margin-bottom:0;}
.sec-free-host{position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:6;}
.prev-row{--volta-rail:0px;--volta-top:2px;--row-note-height:0px;display:flex;flex-wrap:nowrap;align-items:flex-end;margin-bottom:10px;overflow:visible;padding-top:0;padding-bottom:2px;}
.prev-row.has-volta{--volta-rail:0px;}
.prev-row.has-volta .p-n{margin-top:var(--volta-rail)}
.prev-seg{display:inline-flex;flex-direction:column;align-items:flex-start;margin-right:4px;flex-shrink:0;}
/* 严格对位（align:"strict"）预览：每音位一列、三层居中共轴，与 youth/musiclib 成品一致 */
.prev-seg.p-slot{align-items:center !important;font-size:16px;min-width:19.2px;margin:0 2px;}
/* CECP-CHORD-FIT：和弦零宽，完全不参与列宽（长和弦不再撑开数字间距）。
   前两个字对中(=老版位置)，第三个字起零宽悬挂向右延伸；字号一律不变。 */
.prev-seg.p-slot .p-chord{min-width:0;width:0;overflow:visible;white-space:pre;display:flex;flex-direction:row;justify-content:center;align-items:flex-end;font-size:16px;min-height:17px;}
.prev-seg.p-slot .p-chord > *{flex:0 0 auto;}
.prev-seg.p-slot .p-chord .p-chord-head{white-space:pre;}
.prev-seg.p-slot .p-chord .p-chord-tail{display:inline-block;width:0;min-width:0;overflow:visible;white-space:pre;}
.prev-seg.p-slot .p-chord.p-chord-mid .p-chord-tail{width:auto;}
.prev-seg.p-slot.cf-tight{margin-left:0;margin-right:0;min-width:14.4px;}
.prev-seg.p-slot:has(.jp-aug){margin-right:11px;}
.prev-seg.p-slot.cf-tight[data-bb]{margin-right:8px;}
/* 断梁 ! 的编辑器提示：虚线小竖杠，零宽不影响布局，仅 musictool 预览可见 */
.prev-seg.p-slot .p-n{position:relative;}
.mt-bb-mark{position:absolute;right:-4px;top:0;bottom:2px;width:0;border-left:2px dashed var(--accent2);opacity:.55;pointer-events:none;}
.prev-seg.p-slot .p-chord.p-chord-multi{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1px;line-height:1.1;}
.prev-seg.p-slot .p-chord-multi .p-chord-stk{display:block;line-height:1.2;}
/* 叠和弦(上下两个)跟单和弦一样大 */
.prev-seg.p-slot .p-chord-multi .chord-chip{font-size:1em;}
.prev-seg.p-slot .p-lyric{min-height:var(--row-lyric-height,0px);text-align:center;padding:0 1px;}
.prev-seg.p-slot .p-lyric .p-punct{display:inline-block;width:0;overflow:visible;white-space:pre;pointer-events:none;}
.prev-seg.p-slot.p-punct-gap{margin-right:8px;}
.prev-seg.p-barslot{min-width:0;margin:0 3px;}
.strict-label-row{display:block;margin:0 0 2px;line-height:1;}
.p-chord{font-family:'Space Mono',monospace;font-size:12px;font-weight:700;color:var(--accent2);margin-bottom:2px;min-height:13px;white-space:pre;}
.p-chord.empty{visibility:hidden;}
.p-n{font-family:'Space Mono',monospace;color:var(--ink);margin-bottom:1px;line-height:1.2;display:flex;align-items:flex-end;min-height:var(--row-note-height);}
.p-lyric{min-height:var(--row-lyric-height,0px);font-family:'Noto Serif SC',serif;font-size:18px;font-weight:600;color:var(--ink);white-space:pre-wrap;}
/* 加粗＝真的更重一档。字体常只有 400/700，700→800 可能毫无变化，再叠一层极细横向 text-shadow 兜底。 */
.p-lyric.bold{font-weight:800;text-shadow:.32px 0 0 currentColor,-.32px 0 0 currentColor;}
.p-lyric2{margin-top:1px;color:var(--ly2);}.p-lyric3{margin-top:1px;color:var(--ly3);}.p-lyric4{margin-top:1px;color:var(--ly4);}.p-lyric-extra{margin-top:1px;color:hsl(var(--lyric-hue,25),65%,var(--lyric-extra-lightness,29%));}
.chord-gap,.lyric-gap{display:inline-block;white-space:pre;visibility:hidden;pointer-events:none;font:inherit;line-height:inherit;}

/* 音符结构 */
.jp-wrap{display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;min-width:1em;}
.jp-plain{display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;min-width:1em;}
.jp-plain-top{height:12px;}.jp-plain-sym{font-size:15px;line-height:1;text-align:center;display:inline-flex;align-items:center;justify-content:center;width:1em;height:1em;}.jp-plain-sym.is-dash{font-size:19px;position:relative;top:-0.12em;}.jp-plain-bot{height:16px;}
.jp-dot-top,.jp-dot-bot{width:1em;font-size:15px;line-height:.32;color:var(--ink);text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px;position:relative;}
.jp-dot-top{height:8px;justify-content:flex-end;top:-2px;}.jp-dot-bot{height:8px;justify-content:flex-start;}
/* 八度点画成 CSS 实心圆：比字形的 · 更粗更清楚，尺寸与水平对中都不受字体影响 */
.jp-dot-top>span,.jp-dot-bot>span{display:block;width:4px;height:4px;border-radius:50%;background:currentColor;font-size:0;line-height:0;flex:0 0 auto;}
/* 低音点贴近数字；有减时线(8分/16分)时改为贴近下划线。只用 top 位移，盒高恒定 → 不影响整体排版 */
.jp-wrap .jp-dot-bot{top:-10.5px;}
.jp-wrap:has(.jp-u1-line) .jp-dot-bot{top:-1px;}
.jp-wrap:has(.jp-u2-line) .jp-dot-bot{top:2px;}
.jp-wrap:has(.jp-u3-line) .jp-dot-bot{top:5px;}
.sw-lrow:has(.jp-u3-low1) .p-n{padding-bottom:5px;}
.sw-lrow:has(.jp-u3-low2) .p-n{padding-bottom:10px;}
.jp-lines-wrap{width:1em;display:inline-flex;flex-direction:column;align-items:stretch;padding-bottom:4px;position:relative;}
.jp-num-row{width:1em;display:inline-flex;align-items:center;justify-content:center;position:relative;padding-bottom:3px;}
.jp-num{font-size:19px;line-height:1;display:inline-flex;align-items:center;justify-content:center;text-align:center;width:1em;height:1em;position:relative;top:-0.12em;}
/* 附点/延音点：同款实心圆；上下对准数字墨迹中心，左右保持原来的间距 */
.jp-aug{position:absolute;right:-5px;top:47%;transform:translateY(-50%);width:4px;height:4px;border-radius:50%;background:currentColor;font-size:0;line-height:0;pointer-events:none;}
.jp-u1-line{display:block;position:absolute;left:0;right:0;bottom:3px;height:1.5px;background:var(--ink);pointer-events:none;z-index:1;}
.jp-u2-line{display:block;position:absolute;left:0;right:0;bottom:0;height:1.5px;background:var(--ink);pointer-events:none;z-index:1;}
.jp-u3-line{display:block;position:absolute;left:0;right:0;bottom:-3px;height:1.5px;background:var(--ink);pointer-events:none;z-index:1;}
.jp-slur{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px);}
.jp-slur::before{content:'';position:absolute;top:var(--jp-nav-arc-top,2px);left:15%;right:15%;height:8px;border-top:1.5px solid var(--ink);border-left:1.5px solid var(--ink);border-right:1.5px solid var(--ink);border-radius:50% 50% 0 0/100% 100% 0 0;}
.jp-slur-open{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px);}
.jp-slur-open::before{content:'';position:absolute;top:var(--jp-nav-arc-top,2px);left:15%;right:-4px;height:8px;border-top:1.5px solid var(--ink);border-left:1.5px solid var(--ink);border-radius:50% 0 0 0/100% 0 0 0;}
.jp-slur-close{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px);}
.jp-slur-close::before{content:'';position:absolute;top:var(--jp-nav-arc-top,2px);left:-4px;right:15%;height:8px;border-top:1.5px solid var(--ink);border-right:1.5px solid var(--ink);border-radius:0 50% 0 0/0 100% 0 0;}
/* ── 双连音线（~ token：连接左右相邻两音，可与连音组共享音符） ── */
.jp-tie{display:inline-flex;width:0;height:0;position:relative;overflow:visible;pointer-events:none;}
.jp-tie::before{content:'';position:absolute;left:var(--tie-l,-0.75em);top:var(--tie-t,-34px);width:var(--tie-w,1.5em);height:8px;border-top:1.5px solid var(--ink);border-left:1.5px solid var(--ink);border-right:1.5px solid var(--ink);border-radius:50% 50% 0 0/100% 100% 0 0;}
.jp-tuplet{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px);margin-right:1px;}
.jp-tuplet-br{position:absolute;top:var(--jp-nav-arc-top,2px);left:15%;right:15%;height:8px;border-top:1.5px solid var(--ink);border-left:1.5px solid var(--ink);border-right:1.5px solid var(--ink);border-radius:50% 50% 0 0/100% 100% 0 0;pointer-events:none;}
.jp-tuplet-num{position:absolute;top:-2px;left:50%;transform:translateX(-50%);font-size:9px;font-weight:600;line-height:1;padding:0 3px;background:var(--bg);color:var(--ink);pointer-events:none;}

/* ── 小节线 ── */
.jp-bar{display:inline-flex;flex-direction:column;align-items:flex-start;vertical-align:bottom;}
.jp-bar-top{height:12px;}.jp-bar-bot{height:16px;}
.jp-bar-mid{display:inline-flex;align-items:stretch;height:26px;}
.jb-thin{width:1.5px;background:currentColor;flex-shrink:0;}
.jb-thick{width:3.5px;background:currentColor;flex-shrink:0;}
.jb-dots{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:6px;flex-shrink:0;}
.jb-dot{width:3px;height:3px;border-radius:50%;background:currentColor;}
.jp-timesig{display:inline-flex;flex-direction:column;align-items:center;justify-content:flex-end;vertical-align:bottom;flex-shrink:0;min-width:1.42em;margin:0 5px 0 2px;position:relative;top:-1px;line-height:1;}
.jp-timesig-pad{display:block;width:100%;flex-shrink:0;}
.jp-timesig-pad-top{height:2px;}
.jp-timesig-pad-bot{height:3px;}
.jp-timesig-stack{display:inline-flex;flex-direction:column;align-items:stretch;justify-content:center;min-width:1.42em;line-height:1;}
.jp-timesig-top,.jp-timesig-bot{display:flex;align-items:center;justify-content:center;min-width:1.42em;text-align:center;font-size:18px;font-weight:700;line-height:1;}
.jp-timesig-top{padding:0 1px 2px;border-bottom:1.6px solid currentColor;margin-bottom:1px;}
.jp-timesig-bot{padding-top:0;}

/* ── 延长号 ── */
.jp-fermata{display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;position:relative;padding-top:15px;}
.jp-fermata-svg{position:absolute;top:1px;left:50%;margin-left:-9px;width:18px;height:11px;display:block;pointer-events:none;overflow:visible;}
.jp-fermata:not(.has-svg)::before{content:'';position:absolute;top:2px;left:50%;transform:translateX(-50%);width:14px;height:7px;border-top:2px solid currentColor;border-left:2px solid currentColor;border-right:2px solid currentColor;border-radius:7px 7px 0 0/7px 7px 0 0;pointer-events:none;box-sizing:border-box;}
.jp-fermata:not(.has-svg)::after{content:'';position:absolute;top:9px;left:50%;transform:translateX(-50%);width:3.5px;height:3.5px;border-radius:50%;background:currentColor;pointer-events:none;}
.jp-dual{display:inline-flex;flex-direction:column;align-items:center;justify-content:flex-end;vertical-align:bottom;line-height:1;margin:0 .04em;}
.jp-dual-top,.jp-dual-bot{display:inline-flex;align-items:flex-end;}
.jp-dual-top{margin-bottom:-5px;}
.jp-dual-top .jp-dot-bot{height:2px;}
.jp-dual-bot .jp-dot-top{height:2px;}
.jp-dual .jp-dual-top .jp-dot-bot,.jp-dual .jp-dual-bot .jp-dot-top{top:0;}

/* ── 批量填歌词 modal ── */
.lyfill-overlay{display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);align-items:center;justify-content:center;}
.lyfill-overlay.open{display:flex;}
.lyfill-box{background:var(--panel);border:1px solid var(--border2);border-radius:14px;padding:18px;width:480px;max-width:95vw;}
.lyfill-label{font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--ink3);margin-bottom:6px;}
.lyfill-hint{font-size:9px;color:var(--ink2);margin-bottom:10px;line-height:1.6;}
.lyfill-ta{width:100%;height:110px;background:var(--bg);border:1px solid var(--border2);border-radius:6px;color:var(--ink);font-family:'Space Mono',monospace;font-size:12px;padding:8px;resize:vertical;outline:none;line-height:1.6;}
.lyfill-ta:focus{border-color:var(--accent);}
.lyfill-scope{display:flex;gap:10px;margin:8px 0 6px;}
.lyfill-scope label{display:flex;align-items:center;gap:4px;font-size:9px;color:var(--ink2);cursor:pointer;font-family:'Space Mono',monospace;}
.lyfill-stats{font-size:9px;min-height:14px;margin-top:4px;}
.lyfill-stats.warn{color:#f0c040;}.lyfill-stats.ok{color:var(--green);}
.lyfill-btns{display:flex;gap:8px;margin-top:10px;}
.lyfill-ok{flex:1;padding:8px;border-radius:6px;border:none;background:var(--accent);color:#fff;font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;letter-spacing:1px;}
.lyfill-ok:hover{opacity:.85;}
.lyfill-cancel{padding:8px 16px;border-radius:6px;border:1px solid var(--border2);background:transparent;color:var(--ink2);font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;}
.tool-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:12px;height:100%;}
.tool-card{border:1px solid var(--border);border-radius:12px;background:rgba(255,255,255,0.025);padding:12px;min-height:0;overflow:auto;}
.tool-title{font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:var(--ink3);margin-bottom:8px;font-family:'Space Mono',monospace;}
.tool-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;}
.tool-row input,.tool-row select{background:var(--panel2);border:1px solid var(--border);border-radius:5px;color:var(--ink);font-family:'Space Mono',monospace;font-size:11px;padding:6px 8px;outline:none;}
.tool-row input:focus,.tool-row select:focus{border-color:var(--accent);}
.tool-btn{padding:7px 10px;border-radius:6px;border:1px solid var(--border2);background:rgba(255,255,255,0.035);color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;}
.tool-btn:hover{border-color:var(--accent);color:#fff;}
.tool-btn.main{background:var(--accent);border-color:var(--accent);color:#fff;}
.tool-output{font-family:'Space Mono',monospace;font-size:10px;line-height:1.7;color:var(--ink2);white-space:pre-wrap;}
.tool-issue{padding:6px 8px;border-radius:7px;margin-bottom:5px;border:1px solid var(--border);background:rgba(255,255,255,0.025);}
.tool-issue.warn{border-color:rgba(240,192,64,.35);color:#f0c040;}
.tool-issue.ok{border-color:rgba(106,242,168,.25);color:var(--green);}
.tool-issue.bad{border-color:rgba(242,124,106,.35);color:var(--red);}
.tool-preview-box{border:1px solid var(--border);border-radius:9px;background:rgba(0,0,0,.16);padding:10px;max-height:260px;overflow:auto;}
.inp-chord.warn{border-color:rgba(240,192,64,.8)!important;box-shadow:0 0 0 1px rgba(240,192,64,.15);}

/* ── 检查状态 modal ── */
.check-overlay{display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);align-items:center;justify-content:center;}
.check-overlay.open{display:flex;}
.check-box{background:var(--panel);border:1px solid var(--border2);border-radius:14px;padding:18px;width:420px;max-width:95vw;max-height:80vh;overflow-y:auto;}
.check-title{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--ink3);margin-bottom:12px;}
.check-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);}
.check-row:last-child{border-bottom:none;}
.check-sec-name{font-size:10px;color:var(--ink2);flex:1;font-family:'Space Mono',monospace;}
.check-nums{font-size:10px;font-family:'Space Mono',monospace;}
.check-ok{color:var(--green);}.check-warn{color:#f0c040;}
.check-total{margin-top:10px;padding-top:10px;border-top:1px solid var(--border2);font-size:10px;font-family:'Space Mono',monospace;color:var(--ink);}

/* ── 编辑体验增强（搜索 / 移动 / 定位） ── */
:root{--flash-bg:rgba(124,106,247,0.32);}
.seg-search{display:flex;align-items:center;gap:6px;padding:10px 12px 0;flex-shrink:0;}
.seg-search input{flex:1;min-width:0;background:var(--panel2);border:1px solid var(--border);border-radius:6px;color:var(--ink);font-family:'Space Mono',monospace;font-size:11px;padding:6px 8px;outline:none;}
.seg-search input:focus{border-color:var(--accent);}
.seg-search-count{font-size:9px;color:var(--ink3);font-family:'Space Mono',monospace;white-space:nowrap;min-width:30px;text-align:center;}
.free-labels-box{margin:8px 12px 0;border:1px solid var(--border);border-radius:10px;background:var(--panel2);flex-shrink:0;overflow:hidden;}
.free-labels-head{display:flex;align-items:center;gap:6px;padding:5px 8px;}
.free-labels-toggle{flex:1;min-width:0;display:flex;align-items:center;gap:6px;background:none;border:none;color:var(--ink2);font-family:'Space Mono',monospace;font-size:10px;cursor:pointer;padding:2px 0;text-align:left;}
.free-labels-toggle:hover{color:var(--ink);}
.free-labels-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:rgba(124,106,247,0.16);color:var(--accent2);font-size:9px;font-weight:700;}
.free-label-add{font-size:9px;padding:3px 8px;border-radius:6px;border:1px solid rgba(124,106,247,0.35);background:rgba(124,106,247,0.12);color:var(--accent2);cursor:pointer;font-family:'Space Mono',monospace;white-space:nowrap;}
.free-label-add:hover{border-color:var(--accent);background:rgba(124,106,247,0.22);color:var(--ink);}
.free-labels-body{border-top:1px solid var(--border);padding:6px 8px;max-height:165px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;}
.free-label-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:3px 5px;border-radius:6px;background:var(--panel);border:1px solid var(--border);}
.free-label-inp{width:96px;min-width:72px;flex:1 1 82px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;color:var(--ink);font-family:'Space Mono',monospace;font-size:11px;padding:3px 5px;outline:none;}
.free-label-inp:focus{border-color:var(--accent);}
.free-label-jmp{display:inline-flex;align-items:center;gap:3px;font-size:9px;color:var(--ink3);cursor:pointer;white-space:nowrap;flex:none;}
.free-label-jmp input{width:auto;margin:0;accent-color:var(--accent);}
.free-label-anchor{font-size:9px;color:var(--ink3);font-family:'Space Mono',monospace;padding:2px 5px;border-radius:4px;background:var(--panel2);white-space:nowrap;cursor:pointer;border:none;}
.free-label-anchor:hover{color:var(--accent2);}
.free-label-dy-wrap{display:inline-flex;align-items:center;gap:3px;font-size:9px;color:var(--ink3);white-space:nowrap;}
.free-label-dy{width:48px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;color:var(--ink);font-family:'Space Mono',monospace;font-size:10px;padding:2px 4px;outline:none;text-align:center;}
.free-label-dy:focus{border-color:var(--accent);}
.free-label-del{background:none;border:none;color:var(--ink3);cursor:pointer;font-size:11px;padding:2px 4px;line-height:1;}
.free-label-del:hover{color:var(--red);}
.sec-btn:disabled{opacity:.3;cursor:default;pointer-events:none;}
.seg-vcol{display:inline-flex;flex-direction:column;opacity:0;transition:opacity .12s;}
.seg-row:hover .seg-vcol,.seg-vcol:focus-within{opacity:1;}
.btn-seg-vert{background:none;border:none;color:var(--ink3);cursor:pointer;font-size:7px;line-height:1.3;padding:1px 2px;font-family:'Space Mono',monospace;}
.btn-seg-vert:hover{color:var(--accent2);}
.btn-seg-vert:disabled{opacity:.25;cursor:default;pointer-events:none;}
.seg-del-wrap{display:flex;align-items:center;gap:2px;justify-content:flex-end;}
.row-block.row-empty{background:rgba(240,192,64,0.05);}
.row-empty-tag{font-size:8px;color:var(--sel);border:1px dashed rgba(240,192,64,0.5);border-radius:4px;padding:0 4px;line-height:1.5;}
@keyframes segFlashKF{0%{background-color:var(--flash-bg);}100%{background-color:rgba(124,106,247,0);}}
.seg-flash{animation:segFlashKF 1.2s ease-out;}
.seg-hit{background:rgba(240,192,64,0.10);}
.seg-hit-cur{background:rgba(240,192,64,0.26);outline:1px solid rgba(240,192,64,0.55);}
.seg-row-sel{background:rgba(240,192,64,0.16);}
#previewWrap .prev-seg{cursor:pointer;border-radius:4px;}
#previewWrap .prev-seg:hover{background:rgba(124,106,247,0.10);box-shadow:0 0 0 1px rgba(124,106,247,0.38);}
#previewWrap .sec-label{cursor:grab;touch-action:none;}
#previewWrap .sec-label:active{cursor:grabbing;}
#previewWrap .sec-label-free{pointer-events:auto;}
/* 和弦/歌词输入框：聚焦时原地浮起放大，方便编辑长内容 */
.seg-table .inp-chord:focus,.seg-table .inp-lyric:focus{
  position:absolute;top:-2px;z-index:40;
  max-width:none;width:230px;
  font-size:13px!important;opacity:1!important;
  padding:5px 7px;
  background:var(--panel);
  border-color:var(--accent);
  box-shadow:0 6px 18px rgba(0,0,0,0.45),0 0 0 1px var(--accent);
}
.seg-table .inp-chord:focus{left:0;}
.seg-table .inp-lyric:focus{right:0;}
/* 输入框浮起时，{sp} 按钮挪到浮层旁边并压在浮层之上，保持可点 */
.seg-table .inp-chord:focus + .btn-ins-sp,
.seg-table .inp-lyric:focus + .btn-ins-sp{
  position:absolute;top:4px;z-index:41;
  background:var(--panel);color:var(--accent2);border-color:var(--accent2);
}
.seg-table .inp-chord:focus + .btn-ins-sp{left:234px;}
.seg-table .inp-lyric:focus + .btn-ins-sp{right:-26px;}

@media (prefers-color-scheme: light){
  :root{
    --bg:#f3f6fc;--panel:#ffffff;--panel2:#ebf0fa;
    --border:rgba(17,24,39,0.10);--border2:rgba(17,24,39,0.18);
    --ink:rgba(17,24,39,0.92);--ink2:rgba(17,24,39,0.64);--ink3:rgba(17,24,39,0.40);
    --accent:#4a6cff;--accent2:#6d7dff;--red:#d95f5f;--green:#1f9f6c;--sel:#c08a10;
    /* 亮底：三种都要够深 */
    --ly2:#123C8F;--ly3:#0E4F33;--ly4:#5C2178;--lyric-extra-lightness:29%;
    color-scheme:light;
  }
  body{
    background:
      radial-gradient(circle at top right,rgba(74,108,255,0.14),transparent 28%),
      radial-gradient(circle at bottom left,rgba(208,158,50,0.12),transparent 26%),
      var(--bg);
  }
  .topbar{background:rgba(255,255,255,0.9);}
  .ribbon-shell{background:rgba(244,247,253,0.96);}
  .rb-tab:hover{background:rgba(17,24,39,0.04);}
  .rb-tab.on{background:var(--panel);border-color:var(--border2);}
  .ribbon-body{background:var(--panel);}
  .rb-hints{background:rgba(17,24,39,0.03);}
  .top-panel,.seg-pane,.kbd-pane{
    background:linear-gradient(180deg,rgba(255,255,255,0.96),rgba(245,248,255,0.94));
    box-shadow:0 18px 36px rgba(15,23,42,0.10);
  }
  .sec-head,.mid-bar{background:rgba(236,242,252,0.92);}
  .mid-pill{background:rgba(17,24,39,0.04);border-color:rgba(17,24,39,0.08);}
  .mid-pill.active{background:rgba(31,159,108,0.14);border-color:rgba(31,159,108,0.35);color:rgba(18,23,36,0.72);}
  .mid-pill.featured{background:rgba(92,109,255,0.14);border-color:rgba(92,109,255,0.28);}
  .mid-pill.featured strong{color:#3a4bdd;}
  .kbd-pane::-webkit-scrollbar-thumb,.seg-pane-inner::-webkit-scrollbar-thumb,.top-panel::-webkit-scrollbar-thumb{background:rgba(17,24,39,0.16);}
  .kbd-toolbar,.kbd-main,.kbd-actions,.kbd-hintline,.dual-builder{background:rgba(255,255,255,0.82);}
  .kbd-hintline span{background:rgba(17,24,39,0.04);}
  .kbd-hintline kbd{background:rgba(17,24,39,0.08);border-color:rgba(17,24,39,0.18);}
  .kbd-btn.on{box-shadow:0 0 8px rgba(74,108,255,0.35);}
  :root{--flash-bg:rgba(74,108,255,0.24);}
  .seg-hit{background:rgba(192,138,16,0.12);}
  .seg-hit-cur{background:rgba(192,138,16,0.28);outline-color:rgba(192,138,16,0.55);}
  .seg-row-sel{background:rgba(192,138,16,0.18);}
  #previewWrap .prev-seg:hover{background:rgba(74,108,255,0.10);box-shadow:0 0 0 1px rgba(74,108,255,0.35);}
  .row-block.row-empty{background:rgba(192,138,16,0.06);}
  .seg-table .inp-chord:focus,.seg-table .inp-lyric:focus{
    box-shadow:0 6px 18px rgba(15,23,42,0.20),0 0 0 1px var(--accent);
  }
  .lyric-affix-box{background:rgba(17,24,39,0.03);}
  .btn-affix-tog.has-val{color:var(--green);border-color:rgba(31,159,108,0.38);background:rgba(31,159,108,0.10);}
}

@media (max-width: 1100px){
  .work-wrap{flex-direction:column;}
  .top-area{flex:1 1 42%;width:auto;min-width:0;min-height:260px;}
  .work-right{flex:1 1 58%;}
  .split-x,.split-y,.preview-grip{display:none;}
  .work-wrap.swap .top-area,.work-wrap.swap .work-right{order:0;}
  .bottom-area{flex:1;min-height:260px;}
  .ribbon-panel.on,.rb-dual-grid{flex-wrap:wrap;}
  .rb-group,.rb-dual-col{border-right:none;padding-right:0;}
  .tool-grid{grid-template-columns:1fr;}
}

@media (max-width: 760px){
  .topbar{align-items:flex-start;flex-direction:column;}
  .topbar-tabs{margin-left:0;justify-content:flex-start;}
  .top-area{padding:8px;}
  .bottom-area{padding:0 8px 8px;}
  .top-panel,.seg-pane,.kbd-pane{border-radius:12px;}
  .mid-bar{padding:6px 10px;}
  .ribbon-head,.ribbon-body{padding-left:10px;padding-right:10px;}
}
</style>
</head>
<body>

<div class="topbar">
  <div class="dot"></div>
  <div class="topbar-title">简谱编辑器 <span>v3.1</span></div>
  <div class="topbar-tabs">
    <button class="top-tab" data-action="import" type="button">导入</button>
    <button class="top-tab" data-action="bulk-lyric" type="button" title="批量填歌词">⌨ 填歌词</button>
    <button class="top-tab" data-action="check" type="button" title="检查音符与歌词数量">⚑ 检查</button>
    <button class="top-tab on" data-action="justify" type="button" title="预览行两端对齐（只影响预览排版，不改数据）">⇔ 对齐</button>
    <button class="top-tab" id="btnSwapSides" type="button" title="左右对调：预览与编辑区互换左右">⇆ 对调</button>
    <button class="top-tab on" data-top-tab="preview" type="button">预览</button>
    <button class="top-tab" data-top-tab="tools" type="button">工具</button>
    <button class="top-tab" data-top-tab="code" type="button">代码</button>
  </div>
  <label id="strictToggleWrap" class="strict-toggle" title="严格对位：和弦/歌词按音位对齐、@占空位（规则建歌时定死，有音符后锁定，改模式请新建/重做）"><input type="checkbox" id="strictToggle" checked onchange="onStrictToggle(this)"> 严格对位</label>
  <button id="strictFillBtn" class="strict-toggle" type="button" onclick="strictAutoFillClick()" title="按音位数把每格和弦/歌词尾部不足的位自动补 @（内部跳过仍需手打 @）" style="display:none;cursor:pointer;">补 @ 对齐</button>
</div>

<div class="import-overlay" id="importOverlay">
  <div class="import-box">
    <div class="import-label">粘贴 简谱数组代码（[ ... ] 或 var SECTIONS = [...]）</div>
    <textarea id="importTA" placeholder="sections: [&#10;  { name: '主歌', lines: [ ... ] },&#10;],"></textarea>
    <div class="import-err" id="importErr"></div>
    <div class="import-btns">
      <button class="import-ok" onclick="doImport()">导入</button>
      <button class="import-cancel" onclick="closeImport()">取消</button>
    </div>
  </div>
</div>

<div class="ribbon-shell" id="ribbonShell">
  <div class="ribbon-head">
    <button class="rb-tab on" type="button" data-ribbon="basic" onclick="setRibbonTab('basic',true)">常用打谱</button>
    <button class="rb-tab" type="button" data-ribbon="expr" onclick="setRibbonTab('expr',true)">小节 · 跳转</button>
    <button class="rb-tab" type="button" data-ribbon="dual" onclick="setRibbonTab('dual',true)">双行叠音 <span class="shortcut">/</span></button>
    <div class="rb-head-right">
      <button class="rb-mini-btn" id="ribbonHintBtn" type="button" onclick="toggleRibbonHints()" title="展开/收起键盘快捷键参考">? 快捷键</button>
      <button class="rb-mini-btn" id="ribbonCollapseBtn" type="button" onclick="toggleRibbonCollapse()" title="收起/展开上方功能栏，留出更多打谱高度">收起功能栏 ▴</button>
    </div>
  </div>
  <div class="ribbon-body" id="ribbonBody">
    <div class="ribbon-panel on" id="rb-panel-basic">
      <div class="rb-group">
        <div class="rb-numpad">
          <button class="kbd-btn" onclick="inputNote(1)">1</button>
          <button class="kbd-btn" onclick="inputNote(2)">2</button>
          <button class="kbd-btn" onclick="inputNote(3)">3</button>
          <button class="kbd-btn" onclick="inputNote(4)">4</button>
          <button class="kbd-btn" onclick="inputNote(5)">5</button>
          <button class="kbd-btn" onclick="inputNote(6)">6</button>
          <button class="kbd-btn" onclick="inputNote(7)">7</button>
          <button class="kbd-btn rb-zero" onclick="inputNote(0)" title="休止符 0">0休</button>
        </div>
        <div class="rb-group-lbl">音符</div>
      </div>
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <button class="kbd-btn" id="oct-low2" onclick="setOct('low2')">低2</button>
            <button class="kbd-btn" id="oct-low1" onclick="setOct('low1')">低1</button>
            <button class="kbd-btn on" id="oct-mid" onclick="setOct('mid')">中</button>
            <button class="kbd-btn" id="oct-high1" onclick="setOct('high1')">高1</button>
            <button class="kbd-btn" id="oct-high2" onclick="setOct('high2')">高2</button>
            <span class="rb-sep"></span>
            <button class="kbd-btn on" id="mode-insert" onclick="setInputMode('insert')">插入<span class="shortcut">I</span></button>
            <button class="kbd-btn" id="mode-overwrite" onclick="setInputMode('overwrite')">覆盖<span class="shortcut">O</span></button>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn" id="dur-whole" onclick="setDur('whole')">全<span class="shortcut">Q</span></button>
            <button class="kbd-btn" id="dur-half" onclick="setDur('half')">½<span class="shortcut">W</span></button>
            <button class="kbd-btn on" id="dur-quarter" onclick="setDur('quarter')">¼<span class="shortcut">E</span></button>
            <button class="kbd-btn" id="dur-eighth" onclick="setDur('eighth')">⅛<span class="shortcut">R</span></button>
            <button class="kbd-btn" id="dur-16th" onclick="setDur('16th')">¹⁄₁₆<span class="shortcut">T</span></button>
            <button class="kbd-btn" id="dur-32nd" onclick="setDur('32nd')">¹⁄₃₂<span class="shortcut">Y</span></button>
          </div>
        </div>
        <div class="rb-group-lbl">八度 · 音值 · 模式</div>
      </div>
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <button class="kbd-btn" onclick="inputSpecial('-')" title="延音横线 (\)">— 延<span class="shortcut">\\</span></button>
            <button class="kbd-btn" id="dot-btn" onclick="toggleDot()">· 附 关<span class="shortcut">,</span></button>
            <button class="kbd-btn" id="fermata-btn" onclick="toggleFermata()">𝄐 延 关<span class="shortcut">F</span></button>
            <button class="kbd-btn" id="grace-btn" onclick="toggleGrace()" title="前倚音：开启后点数字 1-7 再点主音，或先选主音再开启点数字挂上倚音">⌒ 倚 关<span class="shortcut">G</span></button>
            <button class="kbd-btn" onclick="appendTok(buildSpacerTok())">␣ 空</button>
            <button class="kbd-btn" onclick="toggleCueParenSelected()" style="color:var(--accent2);border-color:rgba(124,106,247,0.35);" title="给选中音符加/去提示括号 (5)（若是双音 0/5 则切换为 0/(5)）">(音) 括</button>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn" id="acc-sharp" onclick="setAccidental('#')">♯ 升<span class="shortcut">K</span></button>
            <button class="kbd-btn" id="acc-flat" onclick="setAccidental('b')">♭ 降<span class="shortcut">J</span></button>
            <button class="kbd-btn" id="acc-natural" onclick="setAccidental('=')">♮ 还原<span class="shortcut">H</span></button>
            <button class="kbd-btn" onclick="setAccidental('')">清</button>
            <span class="rb-sep"></span>
            <button class="kbd-btn" onclick="appendTok('|')">| 小节<span class="shortcut">B</span></button>
            <button class="kbd-btn" onclick="appendTok('||')">|| 双节<span class="shortcut">M</span></button>
          </div>
        </div>
        <div class="rb-group-lbl">基础符号 · 变音 · 小节</div>
      </div>
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <button class="kbd-btn slur-btn" id="slur-btn" onclick="toggleSlur()">( ) 连音<span class="shortcut">S</span></button>
            <button class="kbd-btn slur-btn" onclick="appendTok('~')" title="双连音线：插在两个音之间">~ 双连<span class="shortcut">N</span></button>
            <button class="kbd-btn slur-btn" id="t3-btn" onclick="toggleTuplet(3)">3连</button>
            <button class="kbd-btn slur-btn" id="t5-btn" onclick="toggleTuplet(5)">5连</button>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn slur-btn" id="xslur-btn" onclick="toggleXSlur()">跨线开<span class="shortcut">D</span></button>
            <button class="kbd-btn slur-btn" onclick="closeXSlur()">跨线结<span class="shortcut">X</span></button>
            <button class="kbd-btn" onclick="appendTok('!')" title="断梁：让前后下划线音符不连成一梁（严格对位；不占音位、不用写 @）">! 断梁</button>
            <button class="kbd-btn" onclick="appendInlineTimeSignToken()">拍号</button>
          </div>
        </div>
        <div class="rb-group-lbl">连音 · 记号</div>
      </div>
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <button class="kbd-btn action" onclick="deleteSelected()">⌫ 删</button>
            <button class="kbd-btn action" onclick="undoAction()">↩ 撤</button>
            <button class="kbd-btn action" onclick="clearN()">✕ 清</button>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn" onclick="copySeg()" style="color:var(--green);border-color:rgba(106,242,168,0.25);" title="复制整格 (Alt+C)">复制格</button>
            <button class="kbd-btn" onclick="pasteSeg()" style="color:var(--green);border-color:rgba(106,242,168,0.25);" title="粘贴到后面 (Alt+V)">粘贴格</button>
            <button class="kbd-btn" onclick="pasteSegReplace()" style="color:var(--green);border-color:rgba(106,242,168,0.25);" title="覆盖当前格 (Alt+R)">覆盖格</button>
          </div>
        </div>
        <div class="rb-group-lbl">格编辑</div>
      </div>
    </div>

    <div class="ribbon-panel" id="rb-panel-expr">
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <span class="tie-span-control">
              <button class="kbd-btn slur-btn" onclick="appendSpanTie()" title="按右侧数字向前连接音位；Shift+N 使用相同数字">⌒ 跨音连<span class="shortcut">⇧N</span></button>
              <label class="tie-span-picker">往前 <input id="tie-span" class="tie-span-input" type="number" min="1" step="1" required value="2" inputmode="numeric" aria-label="往前连接音位数" aria-describedby="tie-span-hint" oninput="setTieSpan()" style="padding:3px 4px;width:42px;"> 音位</label>
            </span>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn slur-btn" id="grace-btn-2" onclick="toggleGrace()">⌒ 倚音 关<span class="shortcut">G</span></button>
            <span class="tie-span-hint" id="tie-span-hint" style="margin-top:0;">延音横线算音位；空格/小节线不计</span>
          </div>
        </div>
        <div class="rb-group-lbl">跨音连音 · 倚音</div>
      </div>
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <button class="kbd-btn" onclick="appendTok('|:')">|: 反复开</button>
            <button class="kbd-btn" onclick="appendTok(':|')">:| 反复结</button>
            <button class="kbd-btn" onclick="appendTok('|:|')">|:| 反复段</button>
            <button class="kbd-btn" onclick="appendTok('||/')">||/ 终止</button>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn" onclick="appendTok('[v1')" style="color:var(--accent2);border-color:rgba(124,106,247,0.3);">1. 房开</button>
            <button class="kbd-btn" onclick="appendTok('[v2')" style="color:var(--accent2);border-color:rgba(124,106,247,0.3);">2. 房开</button>
            <button class="kbd-btn" onclick="appendCustomVolta()" style="color:var(--accent2);border-color:rgba(124,106,247,0.3);">自定义房</button>
            <button class="kbd-btn" onclick="appendTok(']v')" style="color:var(--accent2);border-color:rgba(124,106,247,0.3);">房结</button>
            <button class="kbd-btn" onclick="appendCustomToken()" style="color:var(--green);border-color:rgba(106,242,168,0.28);" title="插入自定义 token（如 0/(5)）">自定义Tok</button>
          </div>
        </div>
        <div class="rb-group-lbl">反复小节 · 房子线</div>
      </div>
      <div class="rb-group">
        <div class="rb-group-rows">
          <div class="rb-group-row">
            <button class="kbd-btn" onclick="appendNavTok('fine')" title="曲终：终止线 + Fine，挂在小节线处">Fine 曲终</button>
            <button class="kbd-btn" onclick="appendNavTok('dc')" title="D.C. 从头反复，挂在小节线处">D.C. 从头</button>
            <button class="kbd-btn" onclick="appendNavTok('ds')" title="D.S. 回到记号，挂在小节线处">D.S. 大反复</button>
            <button class="kbd-btn" onclick="appendNavTok('coda')" title="Coda 尾声记号，挂在小节线处">Coda 尾声</button>
            <button class="kbd-btn" onclick="appendNavTok('segno')" title="Segno 记号，挂在小节线处">Segno 记号</button>
          </div>
          <div class="rb-group-row">
            <button class="kbd-btn" onclick="appendTok('*fine')" title="Fine 挂在前一个音正上方，不占音位">Fine 挂音</button>
            <button class="kbd-btn" onclick="appendTok('*dc')" title="D.C. 挂在前一个音正上方，不占音位">D.C. 挂音</button>
            <button class="kbd-btn" onclick="appendTok('*ds')" title="D.S. 挂在前一个音正上方，不占音位">D.S. 挂音</button>
            <button class="kbd-btn" onclick="appendTok('*coda')" title="Coda 挂在前一个音正上方，不占音位">Coda 挂音</button>
            <button class="kbd-btn" onclick="appendTok('*segno')" title="Segno 挂在前一个音正上方，不占音位">Segno 挂音</button>
          </div>
        </div>
        <div class="rb-group-lbl">曲终 · 反复跳转记号</div>
      </div>
    </div>

    <div class="ribbon-panel" id="rb-panel-dual">
      <div class="rb-dual-grid">
        <div class="rb-dual-col">
          <div class="dual-row-top">
            <span class="dual-row-tag">上行</span>
            <input id="dual-top" class="dual-inp" placeholder="如 1 或 0">
            <button class="dual-clear dual-paren-btn" type="button" onclick="toggleDualRowParen('top')" title="包裹或取消括弧提示音 (音)">( )</button>
            <button class="dual-clear" onclick="clearDualRow('top')">清</button>
          </div>
          <div class="dual-picks">
            <button class="dual-pick" onclick="dualPick('top','1')">1</button>
            <button class="dual-pick" onclick="dualPick('top','2')">2</button>
            <button class="dual-pick" onclick="dualPick('top','3')">3</button>
            <button class="dual-pick" onclick="dualPick('top','4')">4</button>
            <button class="dual-pick" onclick="dualPick('top','5')">5</button>
            <button class="dual-pick" onclick="dualPick('top','6')">6</button>
            <button class="dual-pick" onclick="dualPick('top','7')">7</button>
            <button class="dual-pick" onclick="dualPick('top','0')">0</button>
            <button class="dual-pick" onclick="dualPick('top','sp')">sp</button>
            <button class="dual-pick" onclick="dualPick('top','-')">-</button>
          </div>
        </div>
        <div class="rb-dual-col">
          <div class="dual-row-top">
            <span class="dual-row-tag">下行</span>
            <input id="dual-bot" class="dual-inp" placeholder="如 5 或 (5)">
            <button class="dual-clear dual-paren-btn" type="button" onclick="toggleDualRowParen('bot')" title="包裹或取消括弧提示音，如把 5 变成 (5)（配合上行 0 即 0/(5)）">( )</button>
            <button class="dual-clear" onclick="clearDualRow('bot')">清</button>
          </div>
          <div class="dual-picks">
            <button class="dual-pick" onclick="dualPick('bot','1')">1</button>
            <button class="dual-pick" onclick="dualPick('bot','2')">2</button>
            <button class="dual-pick" onclick="dualPick('bot','3')">3</button>
            <button class="dual-pick" onclick="dualPick('bot','4')">4</button>
            <button class="dual-pick" onclick="dualPick('bot','5')">5</button>
            <button class="dual-pick" onclick="dualPick('bot','6')">6</button>
            <button class="dual-pick" onclick="dualPick('bot','7')">7</button>
            <button class="dual-pick" onclick="dualPick('bot','0')">0</button>
            <button class="dual-pick" onclick="dualPick('bot','sp')">sp</button>
            <button class="dual-pick" onclick="dualPick('bot','-')">-</button>
          </div>
        </div>
        <div class="rb-dual-col">
          <div class="dual-tools">
            <strong id="dual-mode-stat" style="font-size:10px;color:var(--ink2);margin-right:4px;">4分</strong>
            <button class="dual-tool on" id="dual-dur-quarter" onclick="setDualDur('quarter')">4分</button>
            <button class="dual-tool" id="dual-dur-eighth" onclick="setDualDur('eighth')">8分</button>
            <button class="dual-tool" id="dual-dur-16th" onclick="setDualDur('16th')">16分</button>
            <button class="dual-tool" id="dual-dur-32nd" onclick="setDualDur('32nd')">32分</button>
            <button class="dual-tool" id="dual-dot-btn" onclick="toggleDualDot()">附点</button>
            <button class="dual-tool" id="dual-fermata-btn" onclick="toggleDualFermata()">延长号</button>
          </div>
          <div class="dual-actions">
            <span class="dual-preview">预览 <code id="dual-preview">1/5</code></span>
            <button class="dual-action main" onclick="insertDualToken()">插入双行</button>
            <button class="dual-action" onclick="clearDualBuilder()">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="kbd-hintline rb-hints" id="ribbonHints">
      <span><kbd>\\</kbd> 延音</span>
      <span><kbd>,</kbd> 附点</span>
      <span><kbd>F</kbd> 延长号</span>
      <span><kbd>G</kbd> 倚音</span>
      <span><kbd>B</kbd> 小节线</span>
      <span><kbd>M</kbd> 双小节</span>
      <span><kbd>/</kbd> 双行面板</span>
      <span><kbd>I / O</kbd> 插入 / 覆盖</span>
      <span><kbd>↑ / ↓</kbd> 八度</span>
      <span><kbd>Alt+C/V/R</kbd> 格子复制 / 粘贴 / 覆盖</span>
    </div>
  </div>
</div>

<!-- ── 状态 + 位置条 ── -->
<div class="mid-bar">
  <span class="mid-pill accent"><strong id="statusLoc">点击下面格子开始编辑</strong></span>
  <span class="mid-pill">音符 <strong id="is-total">0</strong></span>
  <span class="mid-pill">八度 <strong id="is-oct">中</strong></span>
  <span class="mid-pill">时值 <strong id="is-dur">4分</strong></span>
  <span class="mid-pill" id="is-dot-pill">附点 <strong id="is-dot">关</strong></span>
  <span class="mid-pill" id="is-fermata-pill">延长号 <strong id="is-fermata">关</strong></span>
  <span class="mid-pill" id="is-grace-pill">倚音 <strong id="is-grace">关</strong></span>
  <span class="mid-pill accent">房子线 <strong id="is-volta">无</strong></span>
  <span class="mid-pill warn">选区 <strong id="is-select">0</strong></span>
  <span class="mid-pill">剪贴板 <strong id="is-clip">空</strong></span>
  <span class="mid-sel" id="statusSel"></span>
  <span class="mid-tip" id="statusTip"></span>
</div>

<div class="work-wrap">
<div class="top-area">
  <div class="preview-grip" id="previewGrip" title="拖动把预览移到另一侧">⠿ 换边</div>
  <div class="top-panel on" id="top-preview"><div id="previewWrap"></div></div>
  <div class="top-panel" id="top-code">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">ID（文件名）
        <input id="meta-id" placeholder="zmzq-shunfu" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">歌名
        <input id="meta-title" placeholder="顺服" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">歌手 / 乐团 Artist
        <input id="meta-artist" placeholder="赞美之泉" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">专辑 / 其他资料 Sub
        <input id="meta-sub" placeholder="专辑名称、年份或其他资料" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">英文歌名（选填）
        <input id="meta-titleEn" placeholder="Walk Together in Unity" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">作词
        <input id="meta-lyricist" placeholder="词作者姓名" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">作曲
        <input id="meta-composer" placeholder="曲作者姓名" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">原调
        <input id="meta-key" placeholder="A" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">拍号
        <input id="meta-timesign" placeholder="4/4" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">BPM
        <input id="meta-bpm" placeholder="72" type="number" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="grid-column:1/-1;font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">YouTube 链接
        <input id="meta-youtube" placeholder="https://youtu.be/..." style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="grid-column:1/-1;font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">MP3 <span style="color:var(--ink3);font-weight:normal;">（可填 URL 或文件名）</span>
        <input id="meta-mp3" placeholder="https://... 或 song.mp3" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="grid-column:1/-1;font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">封面图 cover <span style="color:var(--ink3);font-weight:normal;">（默认 https://cecpadua.github.io/resouces/covers/）</span>
        <input id="meta-cover" placeholder="song.jpg 或完整 URL" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="grid-column:1/-1;font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">歌词文件 lrc <span style="color:var(--ink3);font-weight:normal;">（默认 https://cecpadua.github.io/resouces/lyrics/）</span>
        <input id="meta-lrc" placeholder="song.lrc 或完整 URL" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;">
      </label>
      <label style="grid-column:1/-1;font-size:9px;color:var(--ink2);font-family:'Space Mono',monospace;letter-spacing:1px;">乐谱图 scoreImg <span style="color:var(--ink3);font-weight:normal;">（每行一张支持多页，或粘贴 JSON 数组；默认 https://cecpadua.github.io/resouces/scoreIMG/）</span>
        <textarea id="meta-scoreimg" rows="2" placeholder="songC_1.jpg&#10;songC_2.jpg 或完整 URL" style="width:100%;margin-top:3px;padding:5px 7px;border-radius:5px;border:1px solid var(--border);background:var(--panel2);color:var(--ink);font-size:11px;font-family:'Space Mono',monospace;resize:vertical;line-height:1.45;"></textarea>
      </label>
    </div>
    <div class="code-box" id="codeBox"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;">
      <button class="copy-btn" onclick="copyCode()" style="margin-top:0;">复制 sections 数组</button>
      <button class="copy-btn" onclick="copyFullJson()" style="margin-top:0;background:var(--accent);border-color:var(--accent);color:#fff;">复制完整 JSON 文件</button>
    </div>
  </div>
  <div class="top-panel" id="top-tools">
    <div class="tool-grid">
      <div class="tool-card">
        <div class="tool-title">检查与整理</div>
        <div class="tool-row">
          <button class="tool-btn main" data-tool-action="check" type="button">重新检查</button>
          <button class="tool-btn" data-tool-action="format" type="button">整理格式</button>
          <button class="tool-btn" data-tool-action="play-line" type="button">播放当前行</button>
          <button class="tool-btn" data-tool-action="play-song" type="button">播放整首</button>
          <button class="tool-btn" data-tool-action="stop" type="button">停止</button>
        </div>
        <div id="toolCheckOut" class="tool-output"></div>
      </div>
      <div class="tool-card">
        <div class="tool-title">试移调</div>
        <div class="tool-row">
          <span style="font-size:10px;color:var(--ink3);">原调</span>
          <input id="tool-from-key" value="C" style="width:58px;">
          <span style="font-size:10px;color:var(--ink3);">目标</span>
          <input id="tool-to-key" value="D" style="width:58px;">
          <button class="tool-btn main" data-tool-action="transpose" type="button">预览</button>
        </div>
        <div id="toolTransposeOut" class="tool-output tool-preview-box"></div>
      </div>
    </div>
  </div>
</div>

<div class="split-x" id="splitX" title="拖动调整预览 / 编辑区宽度"></div>
<div class="work-right">
<div class="bottom-area">
  <div class="seg-pane">
    <datalist id="secLabelPresets">
      <option value="Intro"></option>
      <option value="Verse"></option>
      <option value="Pre-Chorus"></option>
      <option value="Chorus"></option>
      <option value="Bridge"></option>
      <option value="Outro"></option>
      <option value="To Chorus"></option>
    </datalist>
    <datalist id="choralPartPresets">
      <option value="S1"></option>
      <option value="S/A"></option>
      <option value="S"></option>
      <option value="A"></option>
      <option value="T/B"></option>
      <option value="T"></option>
      <option value="B"></option>
      <option value="RH"></option>
      <option value="LH"></option>
    </datalist>
    <div class="seg-search">
      <input id="segSearchInput" placeholder="搜索歌词 / 和弦 / 简谱 / 段落名… (⌘F)" autocomplete="off">
      <span class="seg-search-count" id="segSearchCount"></span>
      <button class="sec-btn" onclick="segSearchPrev()" title="上一个 (Shift+Enter)" type="button">↑</button>
      <button class="sec-btn" onclick="segSearchNext()" title="下一个 (Enter)" type="button">↓</button>
    </div>
    <div class="free-labels-box" id="freeLabelsBox"></div>
    <div class="seg-pane-inner" id="sectionsWrap"></div>
    <button class="add-sec-btn" onclick="addSection()">+ 新增段落</button>
    <button class="add-sec-btn" onclick="openBulkLyric()" style="color:var(--accent2);border-color:rgba(124,106,247,0.3);">⌨ 批量填歌词</button>
  </div>
</div><!-- bottom-area -->
</div><!-- work-right -->
</div><!-- work-wrap -->

<script>
/* ════════════════════════════════════════
   数据
════════════════════════════════════════ */
/* 默认空白起始（原示例谱已删）：一个段落 + 一行 + 一个空格子，打开即可编辑。 */
var data=[
  {name:'主歌',lines:[
    {bold:false,segs:[
      {chord:"", n:"", lyric:""},
    ]}
  ]},
];
var sectionLabels=[];
var freeLabelsOpen=false;

/* ════════════════════════════════════════
   编辑器状态
════════════════════════════════════════ */
var curSi=-1, curLi=-1, curGi=-1, curPt=-1;
// 游标位置（插入点）：-1 = 末尾，>=0 = 在 curTok 前面插入
var curTok=-1;
// 多选范围（含）：selA 是锚点，selB 是终点
var selA=-1, selB=-1;

var oct='mid', dur='quarter', dotOn=false, fermataOn=false, graceOn=false, slurOn=false, xslurOn=false, tupletOn=0;
var tieSpanChoice=2;
var MT_TIE_SPAN_KEY='mt_tie_span_v1';
var dualDur='quarter', dualDot=false, dualFermata=false;
var inlineDualTop='1', inlineDualBot='5', lastInlineDualSide='bot';
var affixOpenMap={};
var accidental='';
var inputMode='insert';
var tokClipboard=[]; // 存 token 数组
var segClipboard=null; // 存格子数组（单格 = 长度 1）

/* ════════════════════════════════════════
   撤销
════════════════════════════════════════ */
var undoStack=[];
function saveUndo(){
  undoStack.push(JSON.stringify({d:data,sl:sectionLabels,si:curSi,li:curLi,gi:curGi,pt:curPt,ct:curTok,sa:selA,sb:selB}));
  if(undoStack.length>80)undoStack.shift();
}
function undoAction(){
  if(!undoStack.length)return;
  var s=JSON.parse(undoStack.pop());
  data=s.d; sectionLabels=Array.isArray(s.sl)?s.sl:[]; curSi=s.si; curLi=s.li; curGi=s.gi; curPt=(typeof s.pt==='number')?s.pt:-1; curTok=s.ct; selA=s.sa; selB=s.sb;
  clearSegSel();
  renderEditor();
  if(curSi>=0)reactivate();
}

/* ════════════════════════════════════════
   工具函数
════════════════════════════════════════ */
function segLocKey(si,li,gi,pt){
  return (typeof pt==='number'&&pt>=0)?(si+'-'+li+'-p'+pt+'-'+gi):(si+'-'+li+'-'+gi);
}
function getLineSegs(line,pt){
  if(!line)return[];
  if(typeof pt==='number'&&pt>=0)return(line.parts&&line.parts[pt]&&Array.isArray(line.parts[pt].segs))?line.parts[pt].segs:[];
  if(Array.isArray(line.segs))return line.segs;
  return[];
}
function getActiveSegs(){
  if(curSi<0||!data[curSi]||!data[curSi].lines[curLi])return[];
  return getLineSegs(data[curSi].lines[curLi],curPt);
}
function getActiveSeg(){
  var segs=getActiveSegs();
  return (curGi>=0&&curGi<segs.length)?segs[curGi]:null;
}
function computeLineParity(line){
  if(!choralIsMultiPartLine(line))return null;
  var parsed=line.parts.map(function(p){
    return choralParsePartMeasures(p,{tokenizeN:saTokenizeN,isDualAtom:saIsDualAtom,alignRow:saAlignRow,songLyricRows:songLyricRows});
  });
  return choralComputeMeasureGrid(parsed);
}
function updateParityBadgeEl(el,line){
  if(!el)return;
  var res=computeLineParity(line);
  if(!res){el.style.display='none';return;}
  el.style.display='inline-block';
  if(res.ok){
    el.className='part-parity-pill ok';
    el.textContent='✓ '+res.measureCount+'小节对齐';
    el.title='各声部小节数与小节内拍数完全一致';
  }else if(res.countMismatch){
    el.className='part-parity-pill warn';
    el.textContent='⚠ 声部小节数不一致';
    el.title=line.parts.map(function(p,i){
      var ps=choralParsePartMeasures(p,{tokenizeN:saTokenizeN,isDualAtom:saIsDualAtom,alignRow:saAlignRow,songLyricRows:songLyricRows});
      return (p.part||('声部'+(i+1)))+': '+ps.measures.length+'小节';
    }).join(' | ');
  }else{
    var m0=res.mismatches[0];
    el.className='part-parity-pill warn';
    el.textContent='⚠ 第'+m0.measureNo+'小节拍数不齐';
    el.title='跨声部不齐小节: '+res.mismatches.map(function(m){return '第'+m.measureNo+'小节';}).join('、');
  }
}
function refreshPartParityPill(si,li){
  var line=data[si]&&data[si].lines&&data[si].lines[li];
  var pill=document.querySelector('.part-parity-pill[data-parity="'+si+'-'+li+'"]');
  updateParityBadgeEl(pill,line);
}
function flatPartToSeg(p){
  var obj={chord:p.chord||'',n:p.n||''};
  var ts=String(p.timeSign||p.ts||p.meter||'').trim();
  if(ts)obj.timeSign=ts;
  songLyricKeys(p).forEach(function(k){if(p[k]!=null&&p[k]!=='')obj[k]=p[k];});
  if(obj.lyric===undefined)obj.lyric='';
  return obj;
}
function getToks(){
  var sg=getActiveSeg();
  if(!sg)return[];
  var n=sg.n;
  return(n&&n.trim())?n.trim().split(/\\s+/):[];
}
function setToks(toks){
  var sg=getActiveSeg();
  if(sg)sg.n=toks.join(' ');
}
function getSelRange(){
  if(selA<0||selB<0)return null;
  return{lo:Math.min(selA,selB),hi:Math.max(selA,selB)};
}
function clearSel(){selA=-1;selB=-1;}
function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
/* ==== SA-CONFORMANCE-REGION-A-BEGIN ====
   shared/strict-align.conformance.js reads between these ASCII markers to run the shared
   test cases against this copy. Markers only, no logic change. Move them with the code. */
function normalizeTimeSignValue(sig){
  var m=String(sig||'').trim().replace(/\\s+/g,'').replace(/\uFF0F/g,'/').match(/^(\\d{1,2})\\/(\\d{1,2})$/);
  return m?(m[1]+'/'+m[2]):'';
}
function extractInlineTimeSignToken(tok){
  var m=String(tok||'').trim().match(/^\\[(?:ts|timesign|meter):([^\\]]+)\\]$/i);
  return m?normalizeTimeSignValue(m[1]):'';
}
/* ── 严格对位（align:"strict"）纯函数 —— 与 shared/strict-align.js 同一套判定。
   srcdoc iframe 隔离，无法 import CecpStrictAlign，故内联于此；判定改动须四/五处同步。
   注意：本模板是字符串，正则里的反斜杠一律双写（\\s、\\{、\\[…）。 */
function saIsDualAtom(tk){
  if(!tk||tk==='/'||tk==='／'||tk==='!'||tk.charAt(0)==='~'||tk.charAt(0)==='*')return false;
  if(tk==='('||tk===')'||tk==='(['||tk==='])'||tk==='}'||tk==='[v1'||tk==='[v2'||tk===']v')return false;
  if(isBarlineTok(tk))return false;
  if(/^\\{(3|5)$/.test(tk))return false;
  if(extractInlineTimeSignToken(tk))return false;
  if(/^\\[v:(.+)\\]$/.test(tk))return false;
  return true;
}
function saTokenizeN(nStr){
  var s=String(nStr||'').trim();if(!s)return [];
  var rawToks=s.split(/\\s+/),toks=[],ti=0;
  while(ti<rawToks.length){
    if(ti+2<rawToks.length && (rawToks[ti+1]==='/'||rawToks[ti+1]==='／') && saIsDualAtom(rawToks[ti]) && saIsDualAtom(rawToks[ti+2])){
      toks.push(rawToks[ti]+'/'+rawToks[ti+2]);ti+=3;continue;
    }
    toks.push(rawToks[ti]);ti++;
  }
  return toks;
}
function saSplitSlots(nStr){return saTokenizeN(nStr).filter(saIsDualAtom);}
function saSplitChordStack(tok){
  if(tok==null)return [];
  return String(tok).split(',').map(function(s){return s.trim();}).filter(function(s){return s.length;});
}
function saParseFieldTokens(str){var s=String(str==null?'':str).trim();return s?s.split(/\\s+/):[];}
/* 歌词智能分词（仅 lyric）——同 shared/strict-align.js：中文连写每字一位、@拖腔、标点粘前字、英文按空格。
   纯 charCode+indexOf 分类，模板内无需转义。改动先改 shared 跑测试再同步回此处。 */
var SA_LYRIC_PUNCT='，。、；：？！…—―～·「」『』（）〔〕【】《》〈〉“”‘’,.;:?!(){}';
function saIsLyricPunctChar(ch){return SA_LYRIC_PUNCT.indexOf(ch)>=0;}
function saIsLyricWordChar(ch){var c=ch.charCodeAt(0);return (c>=48&&c<=57)||(c>=65&&c<=90)||(c>=97&&c<=122)||ch==="'"||ch==='-';}
function saIsLyricSpaceChar(ch){var c=ch.charCodeAt(0);return c===32||c===9||c===10||c===13||c===12288;}
function saTokenizeLyric(str){
  var arr=Array.from(String(str==null?'':str)),toks=[],buf='';
  function flush(){if(buf){toks.push(buf);buf='';}}
  for(var i=0;i<arr.length;i++){
    var ch=arr[i];
    if(saIsLyricSpaceChar(ch)){flush();continue;}
    if(ch==='@'){flush();toks.push('@');continue;}
    if(saIsLyricPunctChar(ch)){
      if(buf)buf+=ch;
      else if(toks.length&&toks[toks.length-1]!=='@')toks[toks.length-1]+=ch;
      else buf+=ch;
      continue;
    }
    if(saIsLyricWordChar(ch)){buf+=ch;continue;}
    flush();toks.push(ch);
  }
  flush();
  return toks;
}
/* 尾随标点拆分（悬挂渲染用）：说，→ base:说 / punct:，；同 shared/strict-align.js。 */
function saSplitTrailingPunct(s){
  s=String(s==null?'':s);
  var i=s.length;
  while(i>0&&saIsLyricPunctChar(s.charAt(i-1)))i--;
  if(i===0)return {base:s,punct:''};
  return {base:s.slice(0,i),punct:s.slice(i)};
}
/* 和弦智能分词（仅 chord）：空格分隔 + @ 自分隔，使 C@@@G@ = C @ @ @ G @；真和弦整体保留、C,G 不拆。同 shared/strict-align.js。 */
function saTokenizeChord(str){
  var s=String(str==null?'':str).trim();
  if(!s)return [];
  var raw=s.split(/\\s+/),out=[];
  for(var i=0;i<raw.length;i++){
    var t=raw[i],buf='';
    for(var j=0;j<t.length;j++){
      var ch=t.charAt(j);
      if(ch==='@'){if(buf){out.push(buf);buf='';}out.push('@');}
      else buf+=ch;
    }
    if(buf)out.push(buf);
  }
  return out;
}
function saAlignField(raw,slotCount,isLyric){
  var toks=isLyric?saTokenizeLyric(raw):saTokenizeChord(raw),vals=[];
  for(var i=0;i<slotCount;i++){var t=i<toks.length?toks[i]:null;vals.push((t==='@'||t==null)?null:t);}
  return {vals:vals,count:toks.length};
}
function saAlignRow(nStr,chord,lyrics){
  var lys=lyrics==null?[]:(Array.isArray(lyrics)?lyrics:[lyrics]);
  var slots=saSplitSlots(nStr),n=slots.length,warnings=[];
  var cf=saAlignField(chord,n);
  /* kind 字段与 shared/strict-align.js 对齐（over/under）：一致性测试抓到这里原先漏了它。
     musictool 自己的校对面板不读 kind，但少一个字段就是行为分家，补上保持四份一致。 */
  if(cf.count!==n)warnings.push({field:'chord',kind:cf.count>n?'over':'under',need:n,got:cf.count,slot:Math.min(cf.count,n)+1});
  var outLy=[];
  for(var k=0;k<lys.length;k++){var lf=saAlignField(lys[k],n,true);outLy.push(lf.vals);if(lf.count!==n)warnings.push({field:k===0?'lyric':'lyric'+(k+1),kind:lf.count>n?'over':'under',need:n,got:lf.count,slot:Math.min(lf.count,n)+1});}
  return {slotCount:n,slots:slots,chords:cf.vals,lyrics:outLy,warnings:warnings};
}
/* ==== SA-CONFORMANCE-REGION-A-END ==== */
function getSegInlineTimeSign(seg){
  if(!seg)return'';
  return normalizeTimeSignValue(seg.timeSign||seg.ts||seg.meter||'');
}
function setSegInlineTimeSign(seg,raw){
  if(!seg)return;
  var trimmed=String(raw||'').trim();
  if(!trimmed){
    delete seg.timeSign;
    delete seg.ts;
    delete seg.meter;
    return;
  }
  seg.timeSign=normalizeTimeSignValue(trimmed)||trimmed;
  delete seg.ts;
  delete seg.meter;
}
var NOTE_MAP={C:0,'B#':0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,Fb:4,'E#':5,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11};
var NOTES_SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
var NOTES_FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
var FLAT_KEYS={F:1,Bb:1,Eb:1,Ab:1,Db:1,Gb:1,Cb:1};
function parseKeyName(key){
  var m=String(key||'').trim().match(/^([A-G](?:#|b)?)(.*)$/);
  return m?{root:m[1],suf:m[2]||''}:{root:'C',suf:''};
}
function trKeyName(key,st,useFlat){
  var p=parseKeyName(key),n=NOTE_MAP[p.root];
  if(n===undefined)return key;
  return (useFlat?NOTES_FLAT:NOTES_SHARP)[(n+st+120)%12]+p.suf;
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
/* justifyRows 开关：musictool 预览默认开启，顶栏「⇔ 对齐」按钮可切换对比 */
var justifyRowsOn=true;
/* ── {sp} 编辑器辅助（musictool 专用，禁止反斜杠） ── */
function mtSetPlainText(el,text){el.textContent=String(text||'');}
function mtMakeSpBtn(inp,commit){
  var b=document.createElement('button');
  b.type='button';
  b.className='btn-ins-sp';
  b.textContent='{sp}';
  b.title='在光标处插入 {sp} 占位空格';
  // 按下时不抢焦点：输入框保持聚焦（浮层不收起），光标位置保留
  b.addEventListener('pointerdown',function(e){e.preventDefault();});
  b.onclick=function(){
    var v=inp.value;
    var start=inp.selectionStart,end=inp.selectionEnd;
    if(typeof start!=='number'){start=v.length;end=v.length;}
    inp.value=v.slice(0,start)+SP_TOKEN+v.slice(end);
    if(commit)commit(inp.value);
    inp.focus();
    var pos=start+SP_TOKEN.length;
    if(inp.setSelectionRange)inp.setSelectionRange(pos,pos);
  };
  return b;
}
function mtWrapWithSpBtn(inp,commit){
  var wrap=document.createElement('div');
  wrap.className='sp-wrap';
  wrap.style.cssText='display:flex;align-items:center;gap:2px;position:relative;min-height:23px;';
  wrap.appendChild(inp);
  wrap.appendChild(mtMakeSpBtn(inp,commit));
  return wrap;
}
/* 合法和弦 token 判定（同 CECP-CHORD-STYLE chordStylePitchClass 的思路，禁止反斜杠）：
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
function trChordToken(raw,st,useFlat){
  raw=String(raw||'');
  if(!isChordLikeToken(raw))return raw;
  var m=raw.match(/^([A-G](?:#|b)?)([^A-G]*)(.*)$/);
  if(m&&m[1]&&!m[3]){
    var rest=m[2]||'';
    rest=rest.replace(/\\/\\s*([A-G](?:#|b)?)/g,function(_,bass){return '/'+trKeyName(bass,st,useFlat);});
    return trKeyName(m[1],st,useFlat)+rest;
  }
  return raw.replace(/(^|[^A-Za-z#b])([A-G](?:#|b)?)(maj|min|dim|aug|sus|add|m(?!aj)|[0-9+\\-#b°øº⁰¹²³⁴⁵⁶⁷⁸⁹]*)(\\/\\s*([A-G](?:#|b)?))?(?=$|[^A-Za-z#b])/g,function(_,lead,root,suf,bassPart,bassRoot){
    var out=trKeyName(root,st,useFlat)+(suf||'');
    if(bassPart)out+='/'+trKeyName(bassRoot,st,useFlat);
    return lead+out;
  });
}
function trChordText(ch,st,useFlat){
  if(!ch)return ch;
  return String(ch).split(/([ \\t\\u3164]+)/).map(function(part){
    return /[^\\s\\u3164]/.test(part)?trChordToken(part,st,useFlat):part;
  }).join('');
}
function chordLooksSuspicious(ch){
  var s=String(ch||'').trim();
  if(!s)return false;
  var cleaned=s.replace(/(^|[^A-Za-z#b])([A-G](?:#|b)?)(maj|min|dim|aug|sus|add|m(?!aj)|[0-9+\\-#b°øº⁰¹²³⁴⁵⁶⁷⁸⁹]*)(\\/\\s*([A-G](?:#|b)?))?(?=$|[^A-Za-z#b])/g,' ');
  return /(^|[^A-Za-z])[H-Z](?:#|b)?(?:m|maj|min|sus|dim|aug|add|\\d|\\/|$)/.test(cleaned);
}
function mtFormatScoreImg(value){
  if(Array.isArray(value)){
    return value.map(function(it){
      if(typeof it==='string')return it.trim();
      if(it&&typeof it==='object')return String(it.url||it.src||it.href||it.path||'').trim();
      return '';
    }).filter(Boolean).join(String.fromCharCode(10));
  }
  return value==null?'':String(value);
}
function mtParseScoreImgList(raw,base){
  var text=String(raw||'').trim();
  if(!text)return [];
  var items=[];
  if(text.charAt(0)==='['){
    try{
      var arr=JSON.parse(text);
      if(Array.isArray(arr))items=arr;
    }catch(e){}
  }
  if(!items.length){
    items=text.split(String.fromCharCode(10)).map(function(line){
      return line.split(String.fromCharCode(13)).join('').trim();
    }).filter(Boolean);
  }
  var out=[];
  items.forEach(function(it){
    var s='';
    if(typeof it==='string')s=it.trim();
    else if(it&&typeof it==='object')s=String(it.url||it.src||it.href||it.path||'').trim();
    if(!s)return;
    var u=resolveMediaUrl(s,base);
    if(u)out.push(u);
  });
  return out;
}
function mtParseScoreImgValue(raw,base){
  var list=mtParseScoreImgList(raw,base);
  if(!list.length)return '';
  return list.length===1?list[0]:list;
}
function resolveMediaUrl(value,base){
  var v=String(value||'').trim();
  if(!v)return '';
  if(/^(https?:)?\\/\\//i.test(v)||/^data:/i.test(v)||v.charAt(0)==='/')return v;
  return base+encodeURI(v).replace(/#/g,'%23');
}

/* ════════════════════════════════════════
   选择操作
════════════════════════════════════════ */
function clickToken(ti, shiftKey){
  if(shiftKey && selA>=0){
    // 扩展选区
    selB=ti;
  } else {
    // 新选区，单选
    selA=ti; selB=ti;
  }
  curTok=ti; // 游标跟随
  renderEditor(curSi,curLi,true);
  reactivate();
}

function clickEnd(shiftKey){
  if(shiftKey && selA>=0){
    // 扩展到末尾：selB = length（用特殊值表示末尾）
    var toks=getToks();
    selB=toks.length; // 超出 = 末尾游标
  } else {
    clearSel();
  }
  curTok=-1;
  renderEditor(curSi,curLi,true);
  reactivate();
}

/* ════════════════════════════════════════
   插入 / 覆盖
════════════════════════════════════════ */
function appendTok(tok){ insertToks([tok]); }
function setTieSpan(report){
  var input=document.getElementById('tie-span'),raw=input.value,n=Number(raw);
  var valid=/^[0-9]+$/.test(raw)&&Number.isSafeInteger(n)&&n>0;
  input.setCustomValidity(valid?'':'请输入大于 0 的整数');
  if(!valid){if(report){input.reportValidity();input.focus();}return false;}
  tieSpanChoice=n;
  try{localStorage.setItem(MT_TIE_SPAN_KEY,String(n));}catch(e){}
  return true;
}
function appendSpanTie(){if(setTieSpan(true))appendTok(tieSpanChoice===1?'~':'~'+tieSpanChoice);}
function initTieSpan(){
  try{var saved=localStorage.getItem(MT_TIE_SPAN_KEY);if(saved){var n=Number(saved);if(/^[0-9]+$/.test(saved)&&Number.isSafeInteger(n)&&n>0)tieSpanChoice=n;}}catch(e){}
  document.getElementById('tie-span').value=String(tieSpanChoice);
}
/* 导航记号按钮：若插入点前一个 token 是小节线，就合并成「小节线+记号」(如 ||coda)，
   这样任意小节线都能配任意导航记号；否则按老样子单独插入(用各自默认小节线)。 */
function appendNavTok(nav){
  if(curSi<0){ appendTok(nav); return; }
  var toks=getToks();
  var at=(curTok>=0?curTok:toks.length);
  var prev=at>0?toks[at-1]:'';
  var BARS={'|':1,'||':1,'||/':1,'|]':1,'|:':1,':|':1,'|:|':1};
  if(BARS[prev]){
    saveUndo();
    toks[at-1]=prev+nav;
    setToks(toks);
    renderEditor();reactivate();
    return;
  }
  appendTok(nav);
}
function inputSpecial(tok){ insertToks([tok]); }
function appendCustomVolta(){
  var label=prompt('输入房线标签，例如 1.2、1.3、2.3');
  if(!label)return;
  label=String(label).trim();
  if(!label)return;
  appendTok('[v:'+label+']');
}
function appendCustomToken(){
  if(curSi<0){alert('请先点选一个简谱格子');return;}
  var raw=prompt('输入 token（可一次输入多个，用空格分隔）\\n双行简谱示例：1/5 2/5 3/6\\n行内拍号示例：[ts:2/4]');
  if(raw===null)return;
  var toks=String(raw).trim().split(/\\s+/).filter(Boolean);
  if(!toks.length)return;
  insertToks(toks);
}
function appendInlineTimeSignToken(){
  if(curSi<0){alert('请先点选一个简谱格子');return;}
  var raw=prompt('输入行内拍号，例如 2/4、3/4、6/8');
  if(raw===null)return;
  var ts=normalizeTimeSignValue(raw);
  if(!ts){alert('拍号格式请用 2/4、3/4、6/8 这种写法');return;}
  insertToks(['[ts:'+ts+']']);
}
function dualInput(which){
  return document.getElementById(which==='bot'?'dual-bot':'dual-top');
}
function dualDurLabel(v){
  return v==='eighth'?'8分':(v==='16th'?'16分':(v==='32nd'?'32分':'4分'));
}
function updateDualToolUI(){
  ['quarter','eighth','16th','32nd'].forEach(function(k){
    var btn=document.getElementById('dual-dur-'+k);
    if(btn)btn.classList.toggle('on',dualDur===k);
  });
  var dotBtn=document.getElementById('dual-dot-btn');
  if(dotBtn)dotBtn.classList.toggle('on',dualDot);
  var fmBtn=document.getElementById('dual-fermata-btn');
  if(fmBtn)fmBtn.classList.toggle('on',dualFermata);
  var stat=document.getElementById('dual-mode-stat');
  if(stat){
    var txt=dualDurLabel(dualDur);
    if(dualDot)txt+=' +附点';
    if(dualFermata)txt+=' +延长';
    stat.textContent=txt;
  }
}
function setDualDur(v){
  dualDur=v;
  updateDualToolUI();
  refreshDualPreview();
}
function toggleDualDot(){
  dualDot=!dualDot;
  updateDualToolUI();
  refreshDualPreview();
}
function toggleDualFermata(){
  dualFermata=!dualFermata;
  updateDualToolUI();
  refreshDualPreview();
}
function dualPick(which,val){
  var el=dualInput(which);
  if(!el)return;
  el.value=val;
  refreshDualPreview();
}
function clearDualRow(which){
  var el=dualInput(which);
  if(!el)return;
  el.value='';
  refreshDualPreview();
}
function applyDualStyle(base){
  var tok=String(base||'').trim().replace(/\s+/g,'');
  if(!tok)return '';
  if(tok==='-'||tok.indexOf('|')>=0)return tok;
  var isSpace=/^sp/.test(tok);
  var hasDur=/_{1,3}$/.test(tok);
  var hasDot=tok.indexOf('·')>=0;
  var hasFermata=/\^$/.test(tok);
  var out=tok;
  if(!hasDot && dualDot && !isSpace)out+='·';
  if(!hasDur){
    if(dualDur==='eighth')out+='_';
    else if(dualDur==='16th')out+='__';
    else if(dualDur==='32nd')out+='___';
  }
  if(!hasFermata && dualFermata && !isSpace && out!=='-')out+='^';
  return out;
}
function buildDualToken(){
  var topEl=dualInput('top');
  var botEl=dualInput('bot');
  var topRaw=topEl?String(topEl.value||'').trim():'';
  var botRaw=botEl?String(botEl.value||'').trim():'';
  if(!topRaw&&!botRaw)return '';
  var topTok=applyDualStyle(topRaw||'sp');
  var botTok=applyDualStyle(botRaw||'sp');
  return topTok+'/'+botTok;
}
function applyInlineDualStyle(base){
  var tok=String(base||'').trim().replace(/\s+/g,'');
  if(!tok)return '';
  if(tok==='-'||tok.indexOf('|')>=0)return tok;
  var isSpace=/^sp/.test(tok);
  var hasDur=/_{1,3}$/.test(tok);
  var hasDot=tok.indexOf('·')>=0;
  var hasFermata=/\^$/.test(tok);
  var out=tok;
  if(!hasDot && dotOn && !isSpace)out+='·';
  if(!hasDur){
    if(dur==='eighth')out+='_';
    else if(dur==='16th')out+='__';
    else if(dur==='32nd')out+='___';
  }
  if(!hasFermata && fermataOn && !isSpace && out!=='-')out+='^';
  return out;
}
function buildInlineDualToken(topRaw,botRaw){
  var top=String(topRaw||'').trim();
  var bot=String(botRaw||'').trim();
  if(!top&&!bot)return '';
  return applyInlineDualStyle(top||'sp')+'/'+applyInlineDualStyle(bot||'sp');
}
function inlineShiftOct(step){
  var os=['low2','low1','mid','high1','high2'];
  var i=os.indexOf(oct);
  var ni=i+step;
  if(ni>=0&&ni<os.length)setOct(os[ni]);
}
function inlineApplyBasicToken(inp,key){
  if(/^[0-7]$/.test(key)){inp.value=buildTok(parseInt(key,10));return true;}
  if(key===' '){inp.value=buildSpacerTok();return true;}
  if(key==='('||key===')'){inp.value=wrapUnwrapCueToken(inp.value);return true;}
  if(key==='\\\\' || key==='-'){inp.value='-';return true;}
  return false;
}
function wrapUnwrapCueToken(tok){
  var t=String(tok||'').trim();
  if(!t)return '';
  var suf='';
  if(t.slice(-1)==='^'){suf='^'+suf;t=t.slice(0,-1);}
  if(t.slice(-3)==='___'){suf='___'+suf;t=t.slice(0,-3);}
  else if(t.slice(-2)==='__'){suf='__'+suf;t=t.slice(0,-2);}
  else if(t.slice(-1)==='_'){suf='_'+suf;t=t.slice(0,-1);}
  if(t.charAt(0)==='('&&t.slice(-1)===')'&&t.length>2&&t.indexOf('(',1)<0){
    return t.slice(1,-1)+suf;
  }
  return '('+t+')'+suf;
}
function toggleDualRowParen(which){
  var el=dualInput(which);
  if(!el)return;
  var nxt=wrapUnwrapCueToken(el.value);
  if(nxt){el.value=nxt;refreshDualPreview();}
}
function toggleCueParenSelected(){
  if(curSi<0){alert('请先点选一个音符（或把光标停在音符上）');return;}
  var toks=getToks(),range=getSelRange();
  var idx=(range&&range.lo>=0&&range.lo<toks.length)?range.lo:((curTok>=0&&curTok<toks.length)?curTok:(toks.length-1));
  if(idx<0||idx>=toks.length){alert('当前格子里没有可加括号的音符');return;}
  var tok=String(toks[idx]||'').trim();
  if(!tok||!saIsDualAtom(tok)){alert('请选择音符或双音（如 5 或 0/5），小节线/圆滑线不支持提示括号');return;}
  saveUndo();
  var slash=tok.indexOf('/');
  if(slash>=0&&slash===tok.lastIndexOf('/')){
    var topPart=tok.slice(0,slash),botPart=tok.slice(slash+1);
    toks[idx]=topPart+'/'+wrapUnwrapCueToken(botPart);
  }else{
    toks[idx]=wrapUnwrapCueToken(tok);
  }
  setToks(toks);
  renderEditor(curSi,curLi);
  reactivate();
  updateInputState();
}
function insertInlineDualToken(si,li,gi,topRaw,botRaw,pt){
  var tok=buildInlineDualToken(topRaw,botRaw);
  if(!tok){alert('请先输入上行或下行音符');return;}
  inlineDualTop=String(topRaw||'').trim()||inlineDualTop;
  inlineDualBot=String(botRaw||'').trim()||inlineDualBot;
  var nPt=(typeof pt==='number')?pt:-1;
  if(curSi!==si||curLi!==li||curPt!==nPt||curGi!==gi){
    curSi=si;curLi=li;curPt=nPt;curGi=gi;curTok=-1;clearSel();
  }
  insertToks([tok]);
}
function refreshDualPreview(){
  var pv=document.getElementById('dual-preview');
  if(!pv)return;
  var tok=buildDualToken();
  pv.textContent=tok||'（待输入）';
}
function insertDualToken(){
  if(curSi<0){alert('请先点选一个简谱格子');return;}
  var tok=buildDualToken();
  if(!tok){alert('请先输入上行或下行音符');return;}
  insertToks([tok]);
}
function clearDualBuilder(){
  var topEl=dualInput('top');
  var botEl=dualInput('bot');
  if(topEl)topEl.value='1';
  if(botEl)botEl.value='5';
  dualDur='quarter';
  dualDot=false;
  dualFermata=false;
  updateDualToolUI();
  refreshDualPreview();
}
function initDualBuilder(){
  var topEl=dualInput('top');
  var botEl=dualInput('bot');
  if(topEl&&!topEl.value)topEl.value='1';
  if(botEl&&!botEl.value)botEl.value='5';
  [topEl,botEl].forEach(function(el){
    if(!el)return;
    el.addEventListener('input',refreshDualPreview);
    el.addEventListener('keydown',function(e){
      if(e.key==='Enter'){
        e.preventDefault();
        insertDualToken();
      }
    });
  });
  updateDualToolUI();
  refreshDualPreview();
}

function insertToks(tokArr){
  if(curSi<0)return;
  saveUndo();
  var toks=getToks();
  var range=getSelRange();

  if(range){
    // 有选区：替换选区内容
    var hi=Math.min(range.hi, toks.length-1);
    var lo=range.lo;
    toks.splice(lo, hi-lo+1, ...tokArr);
    curTok=lo+tokArr.length; if(curTok>=toks.length)curTok=-1;
    clearSel();
  } else if(inputMode==='overwrite' && curTok>=0 && curTok<toks.length){
    // 覆盖单个
    toks.splice(curTok,1,...tokArr);
    curTok=curTok+tokArr.length; if(curTok>=toks.length)curTok=-1;
  } else if(curTok>=0 && curTok<toks.length){
    // 插入在游标前
    toks.splice(curTok,0,...tokArr);
    curTok=curTok+tokArr.length;
  } else {
    // 追加到末尾
    toks.push(...tokArr);
    curTok=-1;
  }
  setToks(toks);
  renderEditor(curSi,curLi);
  reactivate();
  updateInputState();
}

function isStandaloneGraceTok(t){
  var s=String(t||'');
  return s.charAt(0)==='{'&&s.slice(-1)==='}'&&s.length>2&&s.indexOf('}')===s.length-1;
}
function isAttachableMainNoteTok(t){
  var s=String(t||'');
  if(!s||!saIsDualAtom(s)||isStandaloneGraceTok(s))return false;
  if(s.charAt(0)==='{'){
    var e=s.indexOf('}');
    if(e>1)s=s.slice(e+1);
  }
  if(!s||s==='-'||s==='sp'||s==='sp_'||s==='sp__'||s==='sp___'||s.charAt(0)==='0')return false;
  return true;
}
function inputNote(n){
  if(graceOn && n>=1 && n<=7){
    var gAtom=buildGraceAtom(n);
    if(accidental)accidental='';
    graceOn=false;
    if(curSi<0){syncToggleUI();updateInputState();syncAccidentalUI();return;}
    var toks=getToks(),range=getSelRange();
    if(range&&range.lo===range.hi&&range.lo>=0&&range.lo<toks.length){
      var selTok=toks[range.lo];
      if(isStandaloneGraceTok(selTok)){
        saveUndo();
        toks[range.lo]=selTok.slice(0,-1)+gAtom+'}';
        setToks(toks);renderEditor(curSi,curLi);reactivate();updateInputState();syncAccidentalUI();
        return;
      }
      if(isAttachableMainNoteTok(selTok)){
        saveUndo();
        if(selTok.charAt(0)==='{'&&selTok.indexOf('}')>1){
          var cIdx=selTok.indexOf('}');
          toks[range.lo]=selTok.slice(0,cIdx)+gAtom+selTok.slice(cIdx);
        }else{
          toks[range.lo]='{'+gAtom+'}'+selTok;
        }
        setToks(toks);renderEditor(curSi,curLi);reactivate();updateInputState();syncAccidentalUI();
        return;
      }
    }
    var prevIdx=(curTok>=0&&curTok<toks.length)?(curTok-1):(toks.length-1);
    if(!range&&prevIdx>=0&&isStandaloneGraceTok(toks[prevIdx])){
      saveUndo();
      toks[prevIdx]=toks[prevIdx].slice(0,-1)+gAtom+'}';
      setToks(toks);renderEditor(curSi,curLi);reactivate();updateInputState();syncAccidentalUI();
      return;
    }
    insertToks(['{'+gAtom+'}']);
    syncAccidentalUI();
    return;
  }
  var tok=buildTok(n);
  if(n!==0 && accidental) accidental='';
  var extra=[];
  if(n!==0 && dur==='whole'){extra=['-','-','-'];}
  else if(n!==0 && dur==='half'){extra=['-'];}
  if(n!==0 && curSi>=0){
    var toks0=getToks(),range0=getSelRange();
    if(range0&&range0.lo===range0.hi&&isStandaloneGraceTok(toks0[range0.lo])){
      insertToks([toks0[range0.lo]+tok,...extra]);
      syncAccidentalUI();
      return;
    }
    var pIdx=(curTok>=0&&curTok<toks0.length)?(curTok-1):(toks0.length-1);
    if(!range0&&inputMode!=='overwrite'&&pIdx>=0&&isStandaloneGraceTok(toks0[pIdx])){
      saveUndo();
      toks0.splice(pIdx,1,toks0[pIdx]+tok,...extra);
      if(curTok>=0)curTok=pIdx+1+extra.length;
      setToks(toks0);renderEditor(curSi,curLi);reactivate();updateInputState();syncAccidentalUI();
      return;
    }
  }
  insertToks([tok,...extra]);
  syncAccidentalUI();
}

function deleteSelected(){
  if(curSi<0)return;
  saveUndo();
  var toks=getToks();
  var range=getSelRange();
  if(range){
    var hi=Math.min(range.hi, toks.length-1);
    var lo=range.lo;
    toks.splice(lo, hi-lo+1);
    curTok=toks.length===0?-1:Math.min(lo,toks.length-1);
    clearSel();
  } else if(curTok>=0 && curTok<toks.length){
    toks.splice(curTok,1);
    if(toks.length===0)curTok=-1;
    else curTok=Math.min(curTok,toks.length-1);
  } else {
    toks.pop();
    curTok=-1;
  }
  setToks(toks);
  renderEditor(curSi,curLi);
  reactivate();
  updateInputState();
}

function clearN(){
  var sg=getActiveSeg();
  if(!sg)return;
  saveUndo();
  sg.n='';
  curTok=-1; clearSel();
  renderEditor(curSi,curLi); reactivate();
}

/* ════════════════════════════════════════
   复制 / 剪切 / 粘贴
════════════════════════════════════════ */
function copyToks(){
  if(curSi<0)return;
  var toks=getToks();
  var range=getSelRange();
  if(range){
    var hi=Math.min(range.hi,toks.length-1);
    tokClipboard=toks.slice(range.lo,hi+1);
  } else if(curTok>=0&&curTok<toks.length){
    tokClipboard=[toks[curTok]];
  }
  updateStatus();
}
function cutToks(){copyToks();deleteSelected();}
function pasteToks(){
  if(tokClipboard.length)insertToks(tokClipboard.slice());
}
/* ── 格子多选（Shift+点击同一行的另一个格子） ── */
var segSelAnchor=-1, segSelEnd=-1;
function getSegSelRange(){
  if(segSelAnchor<0||segSelEnd<0)return null;
  return {lo:Math.min(segSelAnchor,segSelEnd),hi:Math.max(segSelAnchor,segSelEnd)};
}
function clearSegSel(){segSelAnchor=-1;segSelEnd=-1;}
function segSelectTo(gi){
  if(curSi<0)return;
  if(segSelAnchor<0)segSelAnchor=curGi;
  segSelEnd=gi;
  markSegSel();
  updateStatus();
}
function markSegSel(){
  document.querySelectorAll('.seg-row-sel').forEach(function(el){el.classList.remove('seg-row-sel');});
  var r=getSegSelRange();
  if(!r||curSi<0)return;
  for(var g=r.lo;g<=r.hi;g++){
    var row=document.querySelector('.seg-row[data-loc="'+segLocKey(curSi,curLi,g,curPt)+'"]');
    if(row)row.classList.add('seg-row-sel');
  }
}
/* segClipboard 现在是数组：单格 = 长度 1 */
function copySeg(){
  if(curSi<0)return;
  var segs=getActiveSegs();
  var r=getSegSelRange();
  if(r){
    var hi=Math.min(r.hi,segs.length-1);
    segClipboard=JSON.parse(JSON.stringify(segs.slice(r.lo,hi+1)));
  }else{
    segClipboard=JSON.parse(JSON.stringify([segs[curGi]]));
  }
  updateStatus();
}
function cutSeg(){
  if(curSi<0)return;
  copySeg();
  saveUndo();
  var segs=getActiveSegs();
  var r=getSegSelRange();
  if(r){
    var hi=Math.min(r.hi,segs.length-1);
    segs.splice(r.lo,hi-r.lo+1);
    clearSegSel();
    if(segs.length){curGi=Math.min(r.lo,segs.length-1);renderEditor();reactivate();}
    else{curSi=-1;curLi=-1;curPt=-1;curGi=-1;renderEditor();updateStatus();}
  }else{
    segs.splice(curGi,1);
    if(segs.length){curGi=Math.min(curGi,segs.length-1);renderEditor();reactivate();}
    else{curSi=-1;curLi=-1;curPt=-1;curGi=-1;renderEditor();updateStatus();}
  }
}
function pasteSeg(){
  if(!segClipboard||!segClipboard.length||curSi<0)return;
  saveUndo();
  var copies=JSON.parse(JSON.stringify(segClipboard));
  // 粘贴到当前格子后面
  var segs=getActiveSegs();
  Array.prototype.splice.apply(segs,[curGi+1,0].concat(copies));
  curGi=curGi+copies.length;
  clearSegSel();
  renderEditor();reactivate();
}
function pasteSegReplace(){
  if(!segClipboard||!segClipboard.length||curSi<0)return;
  saveUndo();
  var copies=JSON.parse(JSON.stringify(segClipboard));
  var segs=getActiveSegs();
  var r=getSegSelRange();
  var lo=r?r.lo:curGi;
  var cnt=r?(Math.min(r.hi,segs.length-1)-r.lo+1):1;
  Array.prototype.splice.apply(segs,[lo,cnt].concat(copies));
  curGi=Math.min(lo+copies.length-1,segs.length-1);
  clearSegSel();
  renderEditor();reactivate();
}

/* ════════════════════════════════════════
   游标移动
════════════════════════════════════════ */
function moveCursor(dir){
  if(curSi<0)return;
  clearSel();
  var toks=getToks();
  if(dir==='left'){
    if(curTok===-1)curTok=toks.length>0?toks.length-1:-1;
    else if(curTok>0)curTok--;
  } else {
    if(curTok>=0&&curTok<toks.length-1)curTok++;
    else curTok=-1;
  }
  renderEditor(curSi,curLi,true); reactivate();
}

/* ════════════════════════════════════════
   focusSeg + 状态栏
════════════════════════════════════════ */
function focusSeg(si,li,gi,reset,pt){
  var nPt=(typeof pt==='number')?pt:-1;
  if(reset||(si!==curSi||li!==curLi||nPt!==curPt||gi!==curGi)){curTok=-1;clearSel();clearSegSel();markSegSel();}
  curSi=si;curLi=li;curPt=nPt;curGi=gi;
  reactivate();
  updateStatus();
  updateInputState();
}

function reactivate(){
  document.querySelectorAll('.tok-field').forEach(function(el){el.classList.remove('n-active');});
  if(curSi<0)return;
  var f=document.querySelector('.tok-field[data-key="'+segLocKey(curSi,curLi,curGi,curPt)+'"]');
  if(f)f.classList.add('n-active');
  updateStatus();
}

function updateStatus(){
  var loc=document.getElementById('statusLoc');
  var sel=document.getElementById('statusSel');
  var tip=document.getElementById('statusTip');
  var selectStat=document.getElementById('is-select');
  var clipStat=document.getElementById('is-clip');
  var segClipTxt=(segClipboard&&segClipboard.length)?segClipboard.length+' 格':(tokClipboard.length?tokClipboard.length+' 项':'空');
  if(curSi<0){
    loc.textContent='点击左边格子开始编辑';
    sel.textContent=''; tip.textContent='';
    if(selectStat)selectStat.textContent='0';
    if(clipStat)clipStat.textContent=segClipTxt;
    return;
  }
  var ptLbl='';
  if(curPt>=0&&data[curSi]&&data[curSi].lines[curLi]&&data[curSi].lines[curLi].parts&&data[curSi].lines[curLi].parts[curPt]){
    ptLbl=' ['+(data[curSi].lines[curLi].parts[curPt].part||('声部'+(curPt+1)))+']';
  }
  loc.textContent=data[curSi].name+' 行'+(curLi+1)+ptLbl+' 格'+(curGi+1);
  var segRange=getSegSelRange();
  var range=getSelRange();
  var toks=getToks();
  if(segRange){
    var scnt=segRange.hi-segRange.lo+1;
    sel.textContent='已选 '+scnt+' 格';
    tip.textContent='Alt+C复制 Alt+X剪切 Alt+R覆盖替换 | Esc取消';
    if(selectStat)selectStat.textContent=String(scnt);
  } else if(range){
    var cnt=Math.min(range.hi,toks.length-1)-range.lo+1;
    sel.textContent='已选 '+cnt+' 个';
    tip.textContent='⌘C复制 ⌘X剪切 ⌘V粘贴 | Alt+C/V/R 格子操作';
    if(selectStat)selectStat.textContent=String(cnt);
  } else if(segClipboard&&segClipboard.length){
    sel.textContent='已复制 '+segClipboard.length+' 格';
    tip.textContent='Alt+V插到后面 Alt+R覆盖当前 | 剪贴板: '+(tokClipboard.length?tokClipboard.join(' '):'空');
    if(selectStat)selectStat.textContent='0';
  } else if(tokClipboard.length){
    sel.textContent='';
    tip.textContent='剪贴板: '+tokClipboard.join(' ');
    if(selectStat)selectStat.textContent='0';
  } else {
    sel.textContent=''; tip.textContent='Alt+C 复制格子 · Shift+点击另一格可多选';
    if(selectStat)selectStat.textContent='0';
  }
  if(clipStat){
    clipStat.textContent=segClipTxt;
  }
}

/* ════════════════════════════════════════
   设置函数
════════════════════════════════════════ */
function setInputMode(m){
  inputMode=m;
  document.getElementById('mode-insert').classList.toggle('on',m==='insert');
  document.getElementById('mode-overwrite').classList.toggle('on',m==='overwrite');
}
function setOct(o){
  oct=o;
  ['low2','low1','mid','high1','high2'].forEach(function(x){document.getElementById('oct-'+x).classList.toggle('on',x===o);});
  updateInputState();
}
function setDur(d){
  dur=d;
  ['whole','half','quarter','eighth','16th','32nd'].forEach(function(x){document.getElementById('dur-'+x).classList.toggle('on',x===d);});
  updateInputState();
}
function syncAccidentalUI(){
  var ids={ '#':'acc-sharp', b:'acc-flat', '=':'acc-natural' };
  Object.keys(ids).forEach(function(k){
    var btn=document.getElementById(ids[k]);
    if(btn)btn.classList.toggle('on',accidental===k);
  });
}
function setAccidental(v){
  accidental=accidental===v?'':v;
  syncAccidentalUI();
}
function syncToggleUI(){
  var dotBtn=document.getElementById('dot-btn');
  if(dotBtn){
    dotBtn.classList.toggle('on',dotOn);
    dotBtn.innerHTML='· 附点 '+(dotOn?'开':'关')+'<span class="shortcut">,</span>';
  }
  var fermataBtn=document.getElementById('fermata-btn');
  if(fermataBtn){
    fermataBtn.classList.toggle('on',fermataOn);
    fermataBtn.innerHTML='𝄐 延长号 '+(fermataOn?'开':'关')+'<span class="shortcut">F</span>';
  }
  ['grace-btn','grace-btn-2'].forEach(function(id){
    var graceBtn=document.getElementById(id);
    if(graceBtn){
      graceBtn.classList.toggle('on',graceOn);
      graceBtn.innerHTML='⌒ 倚音 '+(graceOn?'开':'关')+'<span class="shortcut">G</span>';
    }
  });
  var dotPill=document.getElementById('is-dot-pill');
  if(dotPill){
    dotPill.classList.toggle('active',dotOn);
    dotPill.innerHTML='附点 <strong id="is-dot">'+(dotOn?'开':'关')+'</strong>';
  }
  var fermataPill=document.getElementById('is-fermata-pill');
  if(fermataPill){
    fermataPill.classList.toggle('active',fermataOn);
    fermataPill.innerHTML='延长号 <strong id="is-fermata">'+(fermataOn?'开':'关')+'</strong>';
  }
  var gracePill=document.getElementById('is-grace-pill');
  if(gracePill){
    gracePill.classList.toggle('active',graceOn);
    gracePill.innerHTML='倚音 <strong id="is-grace">'+(graceOn?'开':'关')+'</strong>';
  }
}
function toggleDot(){dotOn=!dotOn;syncToggleUI();updateInputState();}
function toggleFermata(){fermataOn=!fermataOn;syncToggleUI();updateInputState();}
function toggleGrace(){graceOn=!graceOn;syncToggleUI();updateInputState();}
function toggleXSlur(){
  xslurOn=!xslurOn;
  document.getElementById('xslur-btn').classList.toggle('on',xslurOn);
  if(xslurOn)appendTok('([');
}
function closeXSlur(){xslurOn=false;document.getElementById('xslur-btn').classList.remove('on');appendTok('])'); }
function toggleSlur(){
  slurOn=!slurOn;
  document.getElementById('slur-btn').classList.toggle('on',slurOn);
  appendTok(slurOn?'(':')');
}
function refreshTupletBtns(){
  document.getElementById('t3-btn').classList.toggle('on',tupletOn===3);
  document.getElementById('t5-btn').classList.toggle('on',tupletOn===5);
}
function toggleTuplet(n){
  if(tupletOn===n){tupletOn=0;refreshTupletBtns();appendTok('}');return;}
  if(tupletOn!==0)appendTok('}');
  tupletOn=n;refreshTupletBtns();appendTok('{'+n);
}
function buildTok(n){
  var s=''+n;
  if(n!==0){
    if(accidental)s=accidental+s;
    if(oct==='high1')s+="'";else if(oct==='high2')s+="''";
    else if(oct==='low1')s+=',';else if(oct==='low2')s+=',,';
  }
  if(dotOn)s+='·';
  if(dur==='eighth')s+='_';else if(dur==='16th')s+='__';else if(dur==='32nd')s+='___';
  if(fermataOn)s+='^';
  return s;
}
function buildGraceAtom(n){
  var s=''+n;
  if(accidental)s=accidental+s;
  if(oct==='high1')s+="'";else if(oct==='high2')s+="''";
  else if(oct==='low1')s+=',';else if(oct==='low2')s+=',,';
  if(dur==='eighth')s+='_';else if(dur==='32nd')s+='___';else s+='__';
  return s;
}
function buildSpacerTok(){
  var s='sp';if(dur==='eighth')s+='_';else if(dur==='16th')s+='__';else if(dur==='32nd')s+='___';return s;
}

/* ════════════════════════════════════════
   渲染编辑器
════════════════════════════════════════ */
// 拖动状态
var dragSrc={si:-1,li:-1,gi:-1};
// 拖完统一收回 draggable（替代每次 mousedown 挂 once 监听）
document.addEventListener('dragend',function(){
  document.querySelectorAll('.seg-row[draggable="true"]').forEach(function(r){r.draggable=false;});
});

var mtFreeRefreshFrame=0;
function scheduleFreeLabelsRefresh(){
  mtDraftSaveSoon();
  scheduleCode();
  if(mtFreeRefreshFrame)return;
  mtFreeRefreshFrame=requestAnimationFrame(function(){
    mtFreeRefreshFrame=0;
    var scope=document.querySelector('#previewWrap .sw-pages-host')||document.querySelector('#previewWrap .prev-inner');
    if(!scope){renderPreview();return;}
    renderFreeLabelsPreview(scope);
    layoutFreeSectionLabels(scope);
  });
}
function renderFreeLabelsPanel(){
  var box=document.getElementById('freeLabelsBox');
  if(!box)return;
  box.innerHTML='';
  var head=document.createElement('div');
  head.className='free-labels-head';
  var tog=document.createElement('button');
  tog.type='button';
  tog.className='free-labels-toggle';
  tog.setAttribute('aria-expanded',String(!!freeLabelsOpen));
  tog.title='专属段落标记区（独立浮动定位，不撑大任何一行）';
  var arrow=document.createElement('span');
  arrow.textContent=freeLabelsOpen?'▾':'▸';
  var lbl=document.createElement('span');
  lbl.textContent='段落标记';
  var cnt=document.createElement('span');
  cnt.className='free-labels-cnt';
  cnt.textContent=String(sectionLabels.length);
  tog.appendChild(arrow);tog.appendChild(lbl);tog.appendChild(cnt);
  tog.onclick=function(){
    freeLabelsOpen=!freeLabelsOpen;
    renderFreeLabelsPanel();
  };
  var addBtn=document.createElement('button');
  addBtn.type='button';
  addBtn.className='free-label-add';
  addBtn.textContent='+ 新增标记';
  addBtn.title='在专属标记区新增段落标记（可在左侧预览任意拖动位置，不撑开行高）';
  addBtn.onclick=addFreeSectionLabel;
  head.appendChild(tog);head.appendChild(addBtn);
  box.appendChild(head);
  if(!freeLabelsOpen||!sectionLabels.length)return;
  var body=document.createElement('div');
  body.className='free-labels-body';
  sectionLabels.forEach(function(item,idx){
    var row=document.createElement('div');
    row.className='free-label-row';
    row.setAttribute('data-fl-idx',String(idx));
    var pill=document.createElement('span');
    var c=secLabelColor(item.label);
    function syncPill(){
      pill.textContent=String(item.label||'')||'标记';
      c=secLabelColor(item.label);
      if(item.style==='jump'){
        pill.style.cssText='flex:none;font-size:9px;font-weight:600;font-style:italic;letter-spacing:0.4px;color:'+c+';border:1px solid '+c+';background:transparent;padding:0 7px;border-radius:999px;line-height:1.5;';
      }else{
        pill.style.cssText='flex:none;font-size:9px;font-weight:700;letter-spacing:0.4px;color:#ffffff;border:1px solid '+c+';background:'+c+';padding:0 7px;border-radius:999px;line-height:1.5;';
      }
    }
    syncPill();
    var inp=document.createElement('input');
    inp.className='free-label-inp';
    inp.value=item.label||'';
    inp.setAttribute('list','secLabelPresets');
    inp.placeholder='标记文字…';
    inp.oninput=function(){
      item.label=this.value;
      syncPill();
      scheduleFreeLabelsRefresh();
    };
    var jmpWrap=document.createElement('label');
    jmpWrap.className='free-label-jmp';
    var jmpCb=document.createElement('input');
    jmpCb.type='checkbox';
    jmpCb.checked=item.style==='jump';
    jmpCb.onchange=function(){
      saveUndo();
      if(this.checked)item.style='jump';
      else delete item.style;
      syncPill();
      scheduleFreeLabelsRefresh();
    };
    jmpWrap.appendChild(jmpCb);
    jmpWrap.appendChild(document.createTextNode('跳转'));
    var anc=document.createElement('button');
    anc.type='button';
    anc.className='free-label-anchor';
    var sIdx=Math.max(0,parseInt(item.sec,10)||0);
    var lIdx=Math.max(0,parseInt(item.line,10)||0);
    anc.textContent=(data.length>1?('段'+(sIdx+1)+'·'):'')+'行'+(lIdx+1);
    anc.title='点击定位锚点行（左侧预览拖放会自动切到最近行）';
    anc.onclick=function(){
      var rb=document.querySelector('.row-block[data-row="'+sIdx+'-'+lIdx+'"]');
      if(rb){rb.scrollIntoView({block:'center',behavior:'smooth'});flashEl(rb);}
    };
    var dyWrap=document.createElement('label');
    dyWrap.className='free-label-dy-wrap';
    dyWrap.appendChild(document.createTextNode('Y'));
    var dyInp=document.createElement('input');
    dyInp.type='number';
    dyInp.step='2';
    dyInp.className='free-label-dy';
    dyInp.value=String(Math.round(Number(item.dy)||0));
    dyInp.title='相对锚点行顶部的上下偏移（px，负=上方，正=下方）';
    dyInp.oninput=function(){
      var v=Number(this.value);
      item.dy=(this.value===''||!isFinite(v))?0:Math.round(v);
      scheduleFreeLabelsRefresh();
    };
    dyWrap.appendChild(dyInp);
    dyWrap.appendChild(document.createTextNode('px'));
    var del=document.createElement('button');
    del.type='button';
    del.className='free-label-del';
    del.textContent='✕';
    del.title='删除标记';
    del.onclick=function(){delFreeSectionLabel(idx);};
    row.appendChild(pill);row.appendChild(inp);row.appendChild(jmpWrap);row.appendChild(anc);row.appendChild(dyWrap);row.appendChild(del);
    body.appendChild(row);
  });
  box.appendChild(body);
}
function addFreeSectionLabel(){
  var targetSi=(curSi>=0&&data[curSi])?curSi:0;
  var secObj=data[targetSi];
  var targetLi=(curSi===targetSi&&curLi>=0&&secObj&&secObj.lines&&secObj.lines[curLi])?curLi:0;
  var sameCount=sectionLabels.filter(function(lb){
    return (parseInt(lb.sec,10)||0)===targetSi&&(parseInt(lb.line,10)||0)===targetLi;
  }).length;
  var initX=Math.round(Math.min(0.85,sameCount*0.12)*10000)/10000;
  saveUndo();
  sectionLabels.push({label:'Chorus',sec:targetSi,line:targetLi,x:initX,dy:-18});
  freeLabelsOpen=true;
  renderEditor();
  var inputs=document.querySelectorAll('.free-label-inp');
  var lastInp=inputs.length?inputs[inputs.length-1]:null;
  if(lastInp){lastInp.focus();lastInp.select();}
}
function delFreeSectionLabel(idx){
  if(idx<0||idx>=sectionLabels.length)return;
  saveUndo();
  sectionLabels.splice(idx,1);
  renderEditor();
}

function buildSegTable(segs,si,li,pt){
  var tbl=document.createElement('table');tbl.className='seg-table';
  tbl.innerHTML='<tr><th style="width:16px;"></th><th style="width:64px;">和弦</th><th>简谱</th><th style="width:76px;">歌词</th><th style="width:34px;"></th></tr>';

  segs.forEach(function(seg,gi){
    var key=segLocKey(si,li,gi,pt);
    var isActive=(si===curSi&&li===curLi&&curPt===pt&&gi===curGi);
    var tr=document.createElement('tr');
    tr.className='seg-row';
    tr.setAttribute('data-loc',key);

    // 拖动
    tr.addEventListener('dragstart',function(e){
      dragSrc={si:si,li:li,pt:pt,gi:gi};
      tr.classList.add('dragging');
      e.dataTransfer.effectAllowed='move';
      e.dataTransfer.setData('text/plain','');
    });
    tr.addEventListener('dragend',function(){
      tr.classList.remove('dragging');
      document.querySelectorAll('.seg-row').forEach(function(r){r.classList.remove('drag-over');});
    });
    tr.addEventListener('dragover',function(e){
      e.preventDefault();e.dataTransfer.dropEffect='move';
      tr.classList.add('drag-over');
    });
    tr.addEventListener('dragleave',function(){tr.classList.remove('drag-over');});
    tr.addEventListener('drop',function(e){
      e.preventDefault();tr.classList.remove('drag-over');
      var srcPt=(typeof dragSrc.pt==='number')?dragSrc.pt:-1;
      if(dragSrc.si<0||dragSrc.si!==si||dragSrc.li!==li||srcPt!==pt||dragSrc.gi===gi)return;
      saveUndo();
      var list=getLineSegs(data[si].lines[li],pt);
      var item=list.splice(dragSrc.gi,1)[0];
      var tgi=gi>dragSrc.gi?gi-1:gi;
      list.splice(tgi,0,item);
      if(curSi===si&&curLi===li&&curPt===pt&&curGi===dragSrc.gi){
        for(var i=0;i<list.length;i++){if(list[i]===item)curGi=i;}
      }
      dragSrc={si:-1,li:-1,pt:-1,gi:-1};
      renderEditor();if(curSi>=0)reactivate();
    });

    // 手柄
    var tdH=document.createElement('td');
    var h=document.createElement('span');h.className='drag-handle';h.textContent='⠿';h.title='拖动排序';
    tr.draggable=false;
    h.addEventListener('mousedown',function(){tr.draggable=true;});
    h.addEventListener('mouseup',function(){tr.draggable=false;});
    tdH.appendChild(h);tr.appendChild(tdH);

    // 段落标记行（label 块专属 UI）
    if(segIsLabelBlock(seg)){
      tr.className='seg-row seg-row-label';
      var tdLab=document.createElement('td');tdLab.colSpan=3;
      var wrapLab=document.createElement('div');
      wrapLab.style.cssText='display:flex;align-items:center;gap:6px;padding:2px 0;';
      var pill=document.createElement('span');
      pill.textContent=String(seg.label||'')||'标记';
      var pillColor=secLabelColor(seg.label);
      if(seg.style==='jump'){
        pill.style.cssText='flex:none;font-size:9px;font-weight:600;font-style:italic;letter-spacing:0.4px;color:'+pillColor+';border:1px solid '+pillColor+';background:transparent;padding:0 7px;border-radius:999px;line-height:1.5;';
      }else{
        pill.style.cssText='flex:none;font-size:9px;font-weight:700;letter-spacing:0.4px;color:#ffffff;border:1px solid '+pillColor+';background:'+pillColor+';padding:0 7px;border-radius:999px;line-height:1.5;';
      }
      var inpLab=document.createElement('input');
      inpLab.value=seg.label||'';
      inpLab.setAttribute('list','secLabelPresets');
      inpLab.placeholder='标记文字…';
      inpLab.style.cssText='max-width:110px;';
      inpLab.oninput=(function(si,li,pt,gi,pill){return function(){
        var sg=getLineSegs(data[si].lines[li],pt)[gi];if(!sg)return;
        sg.label=this.value;
        pill.textContent=this.value||'标记';
        var c=secLabelColor(this.value);
        if(sg.style!=='jump'){pill.style.background=c;pill.style.borderColor=c;}
        else{pill.style.color=c;pill.style.borderColor=c;}
        schedulePreview(si,li);
      };})(si,li,pt,gi,pill);
      var jmpWrap=document.createElement('label');
      jmpWrap.style.cssText='display:flex;align-items:center;gap:3px;font-size:9px;color:var(--ink3);cursor:pointer;white-space:nowrap;flex:none;';
      var jmpCb=document.createElement('input');
      jmpCb.type='checkbox';
      jmpCb.checked=seg.style==='jump';
      jmpCb.style.cssText='width:auto;margin:0;';
      jmpCb.onchange=(function(si,li,pt,gi){return function(){
        saveUndo();
        var sg=getLineSegs(data[si].lines[li],pt)[gi];if(!sg)return;
        if(this.checked)sg.style='jump';
        else delete sg.style;
        renderEditor();
      };})(si,li,pt,gi);
      jmpWrap.appendChild(jmpCb);
      jmpWrap.appendChild(document.createTextNode('跳转样式'));
      // 横向偏移（px，可负；不影响锚点格子，只微调标记位置）
      var dxWrap=document.createElement('label');
      dxWrap.style.cssText='display:flex;align-items:center;gap:3px;font-size:9px;color:var(--ink3);white-space:nowrap;flex:none;';
      dxWrap.appendChild(document.createTextNode('偏移'));
      var dxInp=document.createElement('input');
      dxInp.type='number';
      dxInp.step='5';
      dxInp.placeholder='0';
      dxInp.value=(seg.dx!=null&&seg.dx!=='')?seg.dx:'';
      dxInp.title='标记横向偏移（px，正右负左；也可先用拖动/▲▼换锚点格子再微调）';
      dxInp.style.cssText='width:56px;';
      dxInp.oninput=(function(si,li,pt,gi){return function(){
        var sg=getLineSegs(data[si].lines[li],pt)[gi];if(!sg)return;
        var v=Number(this.value);
        if(this.value===''||isNaN(v)||v===0)delete sg.dx;
        else sg.dx=v;
        schedulePreview(si,li);
      };})(si,li,pt,gi);
      dxWrap.appendChild(dxInp);
      dxWrap.appendChild(document.createTextNode('px'));
      wrapLab.appendChild(pill);
      wrapLab.appendChild(inpLab);
      wrapLab.appendChild(jmpWrap);
      wrapLab.appendChild(dxWrap);
      tdLab.appendChild(wrapLab);tr.appendChild(tdLab);
      var tdDelLab=document.createElement('td');
      var delWrapLab=document.createElement('div');delWrapLab.className='seg-del-wrap';
      delWrapLab.appendChild(mkSegVCol(si,li,gi,pt));
      var btnDelLab=document.createElement('button');btnDelLab.className='btn-del-seg';btnDelLab.textContent='✕';
      btnDelLab.onclick=(function(si,li,pt,gi){return function(){saveUndo();delSeg(si,li,gi,pt);};})(si,li,pt,gi);
      delWrapLab.appendChild(btnDelLab);
      tdDelLab.appendChild(delWrapLab);tr.appendChild(tdDelLab);
      tbl.appendChild(tr);
      return;
    }

    // 和弦
    var tdC=document.createElement('td');
    var inpC=document.createElement('input');inpC.className='inp-chord'+(chordLooksSuspicious(seg.chord)?' warn':'');inpC.value=seg.chord||'';
    if(chordLooksSuspicious(seg.chord))inpC.title='这个和弦可能无法识别，导出仍会保留原文';
    inpC.oninput=(function(si,li,pt,gi){return function(){var sg=getLineSegs(data[si].lines[li],pt)[gi];if(sg){sg.chord=this.value;schedulePreview(si,li);}};})(si,li,pt,gi);
    tdC.appendChild(mtWrapWithSpBtn(inpC,(function(si,li,pt,gi){return function(v){var sg=getLineSegs(data[si].lines[li],pt)[gi];if(sg){sg.chord=v;schedulePreview(si,li);}};})(si,li,pt,gi)));tr.appendChild(tdC);

    // token field
    var tdN=document.createElement('td');
    var tf=document.createElement('div');
    tf.className='tok-field'+(isActive?' n-active':'');
    tf.setAttribute('data-key',key);
    tf.onclick=(function(si,li,pt,gi){return function(e){
      if(e.target===tf){
        if(e.shiftKey&&curSi===si&&curLi===li&&curPt===pt&&curGi!==gi){segSelectTo(gi);return;}
        if(curSi===si&&curLi===li&&curPt===pt&&curGi===gi)clickEnd(e.shiftKey);
        else focusSeg(si,li,gi,true,pt);
      }
    };})(si,li,pt,gi);
    if(seg.n&&seg.n.trim()){
      seg.n.trim().split(/\\s+/).forEach(function(tok,ti){
        var chip=document.createElement('span');
        var classes='tok-chip';
        if(isActive){
          var range=getSelRange();
          if(range&&ti>=range.lo&&ti<=Math.min(range.hi,seg.n.trim().split(/\\s+/).length-1))classes+=' sel';
          if(curTok===ti)classes+=' cursor';
        }
        chip.className=classes;chip.textContent=tok;
        chip.onclick=(function(si,li,pt,gi,ti){return function(e){
          e.stopPropagation();
          if(e.shiftKey&&curSi===si&&curLi===li&&curPt===pt&&curGi!==gi){segSelectTo(gi);return;}
          if(curSi===si&&curLi===li&&curPt===pt&&curGi===gi)clickToken(ti,e.shiftKey);
          else{curSi=si;curLi=li;curPt=pt;curGi=gi;selA=ti;selB=ti;curTok=ti;renderEditor();reactivate();}
        };})(si,li,pt,gi,ti);
        tf.appendChild(chip);
      });
    }
    var endSpan=document.createElement('span');
    endSpan.className='tok-end'+(isActive&&curTok===-1?' cursor':'');
    endSpan.textContent='▏';
    endSpan.onclick=(function(si,li,pt,gi){return function(e){
      e.stopPropagation();
      if(e.shiftKey&&curSi===si&&curLi===li&&curPt===pt&&curGi!==gi){segSelectTo(gi);return;}
      if(curSi===si&&curLi===li&&curPt===pt&&curGi===gi)clickEnd(e.shiftKey);
      else focusSeg(si,li,gi,true,pt);
    };})(si,li,pt,gi);
    tf.appendChild(endSpan);
    tdN.appendChild(tf);
    var dq=document.createElement('div');
    dq.className='tok-dual-inline'+(isActive?' on':'');
    var dql=document.createElement('span');dql.className='lbl';dql.textContent='上下';
    dq.appendChild(dql);
    var dinTop=document.createElement('input');dinTop.className='in';dinTop.placeholder='上';dinTop.value=inlineDualTop;
    dinTop.readOnly=true;
    var slash=document.createElement('span');slash.className='slash';slash.textContent='/';
    var dinBot=document.createElement('input');dinBot.className='in';dinBot.placeholder='下';dinBot.value=inlineDualBot;
    dinBot.readOnly=true;
    var dParenBtn=document.createElement('button');dParenBtn.className='tok-dual-paren';dParenBtn.type='button';dParenBtn.textContent='( )';
    dParenBtn.title='给当前上行或下行音加/去括号提示 (5)（如把 0/5 切换为 0/(5)）';
    var dqbtn=document.createElement('button');dqbtn.className='btn';dqbtn.textContent='+双行';
    [dinTop,dinBot].forEach(function(el,idx){
      var side=idx===0?'top':'bot';
      el.addEventListener('focus',function(){lastInlineDualSide=side;});
      el.addEventListener('click',function(e){e.stopPropagation();lastInlineDualSide=side;if(!isActive)focusSeg(si,li,gi,true,pt);});
      el.addEventListener('keydown',function(e){
        lastInlineDualSide=side;
        var k=e.key;
        if(k==='Enter'){
          e.preventDefault();e.stopPropagation();
          insertInlineDualToken(si,li,gi,dinTop.value,dinBot.value,pt);
          return;
        }
        if(k==='Backspace' || k==='Delete'){
          e.preventDefault();e.stopPropagation();
          el.value='';
          inlineDualTop=dinTop.value;inlineDualBot=dinBot.value;
          return;
        }
        if(e.metaKey||e.ctrlKey||e.altKey)return;
        if(inlineApplyBasicToken(el,k)){
          e.preventDefault();e.stopPropagation();
          inlineDualTop=dinTop.value;inlineDualBot=dinBot.value;
          return;
        }
        if(k==='ArrowUp'){e.preventDefault();e.stopPropagation();inlineShiftOct(1);return;}
        if(k==='ArrowDown'){e.preventDefault();e.stopPropagation();inlineShiftOct(-1);return;}
        if(k==='q'||k==='Q'){e.preventDefault();e.stopPropagation();setDur('whole');return;}
        if(k==='w'||k==='W'){e.preventDefault();e.stopPropagation();setDur('half');return;}
        if(k==='e'||k==='E'){e.preventDefault();e.stopPropagation();setDur('quarter');return;}
        if(k==='r'||k==='R'){e.preventDefault();e.stopPropagation();setDur('eighth');return;}
        if(k==='t'||k==='T'){e.preventDefault();e.stopPropagation();setDur('16th');return;}
        if(k==='y'||k==='Y'){e.preventDefault();e.stopPropagation();setDur('32nd');return;}
        if(k===','){e.preventDefault();e.stopPropagation();toggleDot();return;}
        if(k==='f'||k==='F'){e.preventDefault();e.stopPropagation();toggleFermata();return;}
        if(k.length===1){
          e.preventDefault();e.stopPropagation();
          return;
        }
      });
    });
    dParenBtn.onclick=(function(dinTop,dinBot){return function(e){
      e.preventDefault();e.stopPropagation();
      var tgt=lastInlineDualSide==='top'?dinTop:dinBot;
      var nxt=wrapUnwrapCueToken(tgt.value);
      if(nxt){
        tgt.value=nxt;
        inlineDualTop=dinTop.value;inlineDualBot=dinBot.value;
      }
    };})(dinTop,dinBot);
    dqbtn.onclick=(function(si,li,pt,gi){return function(e){
      e.preventDefault();e.stopPropagation();
      insertInlineDualToken(si,li,gi,dinTop.value,dinBot.value,pt);
    };})(si,li,pt,gi);
    dq.appendChild(dinTop);dq.appendChild(slash);dq.appendChild(dinBot);dq.appendChild(dParenBtn);dq.appendChild(dqbtn);
    tdN.appendChild(dq);
    var tsWrap=document.createElement('div');
    tsWrap.className='tok-meta-inline';
    var tsLbl=document.createElement('span');tsLbl.className='lbl';tsLbl.textContent='拍号';
    var tsInp=document.createElement('input');tsInp.className='in';tsInp.placeholder='2/4';tsInp.value=seg.timeSign||seg.ts||seg.meter||'';
    tsInp.oninput=(function(si,li,pt,gi){return function(){
      var sg=getLineSegs(data[si].lines[li],pt)[gi];if(!sg)return;
      setSegInlineTimeSign(sg,this.value);
      schedulePreview(si,li);
    };})(si,li,pt,gi);
    tsWrap.appendChild(tsLbl);tsWrap.appendChild(tsInp);
    tdN.appendChild(tsWrap);
    tr.appendChild(tdN);

    // 按需追加歌词行，沿用 lyric / lyric2 / lyricN 格式。
    var tdL=document.createElement('td');tdL.style.cssText='vertical-align:middle;';
    (function(si,li,pt,gi,cell,target){
      var baseMin=pt>=0?1:4;
      var count=Math.max(baseMin,songLyricKeys(cell).length);
      var fields=document.createElement('div');target.appendChild(fields);
      function appendLyric(index){
        var key=index===1?'lyric':'lyric'+index;
        var input=document.createElement('input');input.className='inp-lyric';input.value=cell[key]||'';
        input.setAttribute('aria-label','第 '+index+' 行歌词');input.dataset.lyricKey=key;
        input.placeholder=index===1?'歌词…':'第 '+index+' 行歌词…';
        input.style.cssText='display:block;'+(index>1?'margin-top:2px;':'');
        function update(value){var sg=getLineSegs(data[si].lines[li],pt)[gi];if(sg){sg[key]=value;schedulePreview(si,li);}}
        input.oninput=function(){update(this.value);};
        fields.appendChild(mtWrapWithSpBtn(input,update));return input;
      }
      for(var i=1;i<=count;i++)appendLyric(i);
      var add=document.createElement('button');add.className='btn-add-seg';add.textContent='+ 歌词行';
      add.type='button';add.title='添加下一段歌词，支持五段及更多';
      add.onclick=function(){saveUndo();count++;cell['lyric'+count]='';appendLyric(count).focus();};
      target.appendChild(add);
    })(si,li,pt,gi,seg,tdL);
    tr.appendChild(tdL);

    // 删除 + 上下移
    var tdD=document.createElement('td');
    var delWrap=document.createElement('div');delWrap.className='seg-del-wrap';
    delWrap.appendChild(mkSegVCol(si,li,gi,pt));
    var btnD=document.createElement('button');btnD.className='btn-del-seg';btnD.textContent='✕';
    btnD.onclick=(function(si,li,pt,gi){return function(){saveUndo();delSeg(si,li,gi,pt);};})(si,li,pt,gi);
    delWrap.appendChild(btnD);
    tdD.appendChild(delWrap);tr.appendChild(tdD);
    tbl.appendChild(tr);
  });

  // + 格子
  var trAdd=document.createElement('tr');
  var tdAdd=document.createElement('td');tdAdd.colSpan=5;tdAdd.style.paddingTop='3px';
  var ab=document.createElement('button');ab.className='btn-add-seg';ab.textContent='+ 格子';
  ab.onclick=(function(si,li,pt){return function(){saveUndo();addSeg(si,li,pt);};})(si,li,pt);
  tdAdd.appendChild(ab);
  if(pt<0){
    var albBtn=document.createElement('button');albBtn.className='btn-add-seg';albBtn.textContent='+ 段落标记';albBtn.style.marginLeft='10px';
    albBtn.title='插入段落标记（Chorus / Bridge…），插入后可改文字、拖动排序';
    albBtn.onclick=(function(si,li){return function(){saveUndo();addLabelSeg(si,li);};})(si,li);
    tdAdd.appendChild(albBtn);
  }
  trAdd.appendChild(tdAdd);tbl.appendChild(trAdd);
  return tbl;
}

function renderEditor(onlySi,onlyLi,skipPreview){
  var wrap=document.getElementById('sectionsWrap');
  var _keepScroll=wrap.scrollTop;
  var oldRow=typeof onlySi==='number'&&typeof onlyLi==='number'?wrap.querySelector('.row-block[data-row="'+onlySi+'-'+onlyLi+'"]'):null;
  var partial=!!(oldRow&&data[onlySi]&&data[onlySi].lines[onlyLi]);
  if(!partial){wrap.innerHTML='';renderFreeLabelsPanel();}
  data.forEach(function(sec,si){
    if(partial&&si!==onlySi)return;
    var sb=partial?oldRow.parentNode:document.createElement('div');
    if(!partial){sb.className='sec-block';
    sb.setAttribute('data-si',si);
    var sh=document.createElement('div');sh.className='sec-head';
    sh.innerHTML='<input class="sec-name-input" value="'+esc(sec.name)+'" oninput="data['+si+'].name=this.value;schedulePreview('+si+',-1)">'+
      '<button class="sec-btn" onclick="addLine('+si+')">+行</button>'+
      '<button class="sec-btn" onclick="moveSection('+si+',-1)" title="段落上移"'+(si===0?' disabled':'')+'>↑</button>'+
      '<button class="sec-btn" onclick="moveSection('+si+',1)" title="段落下移"'+(si===data.length-1?' disabled':'')+'>↓</button>'+
      '<button class="sec-btn del" onclick="delSection('+si+')">删</button>';
    sb.appendChild(sh);
    }

    sec.lines.forEach(function(line,li){
      if(partial&&li!==onlyLi)return;
      var isMp=choralIsMultiPartLine(line);
      var hasSegs=isMp?line.parts.some(function(p){return p.segs&&p.segs.length;}):(line.segs&&line.segs.length);
      var rb=document.createElement('div');rb.className='row-block'+(hasSegs?'':' row-empty');
      rb.setAttribute('data-row',si+'-'+li);
      var rm=document.createElement('div');rm.className='row-meta';
      var barVal=(line.barNo!=null&&line.barNo!=='')?String(line.barNo):'';
      rm.innerHTML='<span class="row-idx">ROW '+(li+1)+'</span>'+
        (hasSegs?'':'<span class="row-empty-tag">空行</span>')+
        '<label class="bold-toggle"><input type="checkbox" '+(line.bold?'checked':'')+' onchange="data['+si+'].lines['+li+'].bold=this.checked;schedulePreview('+si+','+li+')"> 副歌</label>'+
        '<label class="bold-toggle" title="强制从此行开始换到下一页 A4 (pageBreak)"><input type="checkbox" '+(line.pageBreak?'checked':'')+' onchange="data['+si+'].lines['+li+'].pageBreak=this.checked;schedulePreview('+si+','+li+')"> 换页</label>'+
        '<input class="row-barno-inp" type="number" min="1" placeholder="小节号" title="可选：行首显示起始小节号 (barNo)" value="'+esc(barVal)+'" oninput="updateLineBarNo('+si+','+li+',this.value)">'+
        '<button class="sec-btn btn-affix-tog'+(hasLyricAffixes(line)?' has-val':'')+'" type="button" data-affix-btn="'+si+'-'+li+'" onclick="toggleLineAffixBox('+si+','+li+')" title="编辑各段行首前缀 (如 (齐)1.) 与行尾提示 (如 (接唱第3段))">词前/词尾</button>'+
        (isMp
          ? ('<span class="part-parity-pill" data-parity="'+si+'-'+li+'"></span>'+
             '<button class="sec-btn" type="button" onclick="addPartTrack('+si+','+li+')">+ 声部</button>'+
             '<button class="sec-btn" type="button" onclick="addPianoTracks('+si+','+li+')" title="一键添加钢琴右手 RH + 左手 LH（简谱隐藏、五线谱底部大谱表显示）">+ 钢琴</button>'+
             '<button class="sec-btn" type="button" onclick="convertToSingleVoice('+si+','+li+')" title="仅保留第一个声部还原为单声部">转单声部</button>')
          : ('<button class="sec-btn" type="button" onclick="convertToMultiPart('+si+','+li+')" title="升级为多声部合唱行">转多声部</button>'))+
        '<button class="sec-btn" onclick="moveLine('+si+','+li+',-1)" title="上移"'+(li===0?' disabled':'')+'>↑</button>'+
        '<button class="sec-btn" onclick="moveLine('+si+','+li+',1)" title="下移"'+(li===sec.lines.length-1?' disabled':'')+'>↓</button>'+
        '<button class="row-del" onclick="delLine('+si+','+li+')">✕</button>';
      rb.appendChild(rm);
      var lineAffixKey=si+'-'+li;
      var showLineAffix=(!isMp&&(hasLyricAffixes(line)||affixOpenMap[lineAffixKey]))||(isMp&&(hasLyricAffixes(line)||affixOpenMap[lineAffixKey]));
      if(showLineAffix){
        var segsRef=isMp?(line.parts[0]&&line.parts[0].segs||[]):line.segs;
        rb.appendChild(buildLyricAffixBox(line,segsRef,si,li,lineAffixKey));
      }
      if(isMp){
        updateParityBadgeEl(rm.querySelector('.part-parity-pill'),line);
        line.parts.forEach(function(part,pi){
          if(!Array.isArray(part.segs))part.segs=[flatPartToSeg(part)];
          var trk=document.createElement('div');trk.className='part-track';
          trk.setAttribute('data-part',si+'-'+li+'-'+pi);
          var th=document.createElement('div');th.className='part-track-head';
          var pinp=document.createElement('input');pinp.className='part-name-inp';
          pinp.setAttribute('list','choralPartPresets');
          pinp.placeholder='声部(如 S/A)';
          pinp.value=part.part||'';
          pinp.oninput=(function(si,li,pi){return function(){
            var pr=data[si]&&data[si].lines[li]&&data[si].lines[li].parts&&data[si].lines[li].parts[pi];
            if(!pr)return;
            pr.part=this.value;
            schedulePreview(si,li);
          };})(si,li,pi);
          var grpSel=document.createElement('select');grpSel.className='part-group-sel';
          [['choir','合唱'],['solo','领唱'],['piano','钢琴']].forEach(function(optDef){
            var opt=document.createElement('option');opt.value=optDef[0];opt.textContent=optDef[1];grpSel.appendChild(opt);
          });
          grpSel.value=(part.group==='solo'||part.group==='piano')?part.group:'choir';
          grpSel.title='声部分组（钢琴轨在人声简谱中隐藏，在五线谱底部显示为大谱表）';
          grpSel.onchange=(function(si,li,pi){return function(){
            saveUndo();
            var pr=data[si]&&data[si].lines[li]&&data[si].lines[li].parts&&data[si].lines[li].parts[pi];
            if(!pr)return;
            pr.group=(this.value==='solo'||this.value==='piano')?this.value:'choir';
            schedulePreview(si,li);
          };})(si,li,pi);
          var partAffixKey=si+'-'+li+'-p'+pi;
          var bPartAff=document.createElement('button');
          bPartAff.className='sec-btn btn-affix-tog'+(hasLyricAffixes(part)?' has-val':'');
          bPartAff.type='button';bPartAff.textContent='词前/词尾';
          bPartAff.setAttribute('data-affix-btn',partAffixKey);
          bPartAff.title='编辑本声部各段词前 / 词尾（JSON 导出保留）';
          bPartAff.onclick=(function(k,si,li){return function(){toggleAffixBox(k,si,li);};})(partAffixKey,si,li);
          var spacer=document.createElement('span');spacer.style.flex='1';
          var bUp=document.createElement('button');bUp.className='sec-btn';bUp.type='button';bUp.textContent='↑';bUp.title='声部上移';
          if(pi===0)bUp.disabled=true;
          bUp.onclick=(function(si,li,pi){return function(){movePartTrack(si,li,pi,-1);};})(si,li,pi);
          var bDn=document.createElement('button');bDn.className='sec-btn';bDn.type='button';bDn.textContent='↓';bDn.title='声部下移';
          if(pi===line.parts.length-1)bDn.disabled=true;
          bDn.onclick=(function(si,li,pi){return function(){movePartTrack(si,li,pi,1);};})(si,li,pi);
          var bDel=document.createElement('button');bDel.className='sec-btn del';bDel.type='button';bDel.textContent='✕';bDel.title='删除声部';
          if(line.parts.length<=1)bDel.disabled=true;
          bDel.onclick=(function(si,li,pi){return function(){delPartTrack(si,li,pi);};})(si,li,pi);
          th.appendChild(pinp);th.appendChild(grpSel);th.appendChild(bPartAff);th.appendChild(spacer);th.appendChild(bUp);th.appendChild(bDn);th.appendChild(bDel);
          trk.appendChild(th);
          if(hasLyricAffixes(part)||affixOpenMap[partAffixKey]){
            trk.appendChild(buildLyricAffixBox(part,part.segs,si,li,partAffixKey));
          }
          trk.appendChild(buildSegTable(part.segs,si,li,pi));
          rb.appendChild(trk);
        });
      }else{
        rb.appendChild(buildSegTable(line.segs,si,li,-1));
      }
      if(partial)oldRow.replaceWith(rb);else sb.appendChild(rb);
    });

    if(!partial){
    var arb=document.createElement('button');arb.className='add-row-btn';arb.textContent='+ 新行';
    arb.onclick=(function(si){return function(){saveUndo();addLine(si);};})(si);
    sb.appendChild(arb);
    wrap.appendChild(sb);
    }
  });
  wrap.scrollTop=_keepScroll;
  segSearchRefresh();
  markSegSel();
  if(!skipPreview){if(partial)schedulePreview(onlySi,onlyLi);else renderPreview();}
}

/* ▲▼ 格子上下移动按钮列 */
function mkSegVCol(si,li,gi,pt){
  var nPt=(typeof pt==='number')?pt:-1;
  var col=document.createElement('span');col.className='seg-vcol';
  var segCnt=getLineSegs(data[si].lines[li],nPt).length;
  var up=document.createElement('button');up.className='btn-seg-vert';up.textContent='▲';up.title=(nPt>=0?'声部内上移':'上移一格（行首时移到上一行末尾）');up.type='button';
  if((nPt>=0&&gi===0)||(nPt<0&&li===0&&gi===0))up.disabled=true;
  up.onclick=(function(si,li,gi,nPt){return function(e){e.stopPropagation();moveSegVert(si,li,gi,-1,nPt);};})(si,li,gi,nPt);
  var dn=document.createElement('button');dn.className='btn-seg-vert';dn.textContent='▼';dn.title=(nPt>=0?'声部内下移':'下移一格（行尾时移到下一行开头）');dn.type='button';
  if((nPt>=0&&gi>=segCnt-1)||(nPt<0&&li>=data[si].lines.length-1&&gi>=segCnt-1))dn.disabled=true;
  dn.onclick=(function(si,li,gi,nPt){return function(e){e.stopPropagation();moveSegVert(si,li,gi,1,nPt);};})(si,li,gi,nPt);
  col.appendChild(up);col.appendChild(dn);
  return col;
}

function addSection(){saveUndo();data.push({name:'新段落',lines:[{bold:false,segs:[{chord:'',n:'',lyric:''}]}]});renderEditor();}
function moveSection(si,dir){
  var ni=si+dir;
  if(ni<0||ni>=data.length)return;
  var oldTopA=elTop('.sec-block[data-si="'+si+'"]');
  var oldTopB=elTop('.sec-block[data-si="'+ni+'"]');
  saveUndo();
  var tmp=data[si];data[si]=data[ni];data[ni]=tmp;
  sectionLabels.forEach(function(lb){
    if(lb.sec===si)lb.sec=ni;
    else if(lb.sec===ni)lb.sec=si;
  });
  if(curSi===si)curSi=ni;else if(curSi===ni)curSi=si;
  renderEditor();if(curSi>=0)reactivate();
  var movedEl=document.querySelector('.sec-block[data-si="'+ni+'"]');
  var otherEl=document.querySelector('.sec-block[data-si="'+si+'"]');
  flipFromTops([{el:movedEl,oldTop:oldTopA},{el:otherEl,oldTop:oldTopB}]);
  revealMoved(movedEl);
}
function delSection(si){
  saveUndo();
  data.splice(si,1);
  sectionLabels=sectionLabels.filter(function(lb){return lb.sec!==si;});
  sectionLabels.forEach(function(lb){if(lb.sec>si)lb.sec--;});
  if(curSi===si){curSi=-1;curLi=-1;curPt=-1;curGi=-1;}
  renderEditor();
}
function addLine(si){saveUndo();data[si].lines.push({bold:false,segs:[{chord:'',n:'',lyric:''}]});renderEditor();}
function moveLine(si,li,dir){
  var ni=li+dir;
  if(ni<0||ni>=data[si].lines.length)return;
  var oldTopA=elTop('.row-block[data-row="'+si+'-'+li+'"]');
  var oldTopB=elTop('.row-block[data-row="'+si+'-'+ni+'"]');
  saveUndo();
  var tmp=data[si].lines[li];data[si].lines[li]=data[si].lines[ni];data[si].lines[ni]=tmp;
  sectionLabels.forEach(function(lb){
    if(lb.sec!==si)return;
    if(lb.line===li)lb.line=ni;
    else if(lb.line===ni)lb.line=li;
  });
  if(curSi===si&&curLi===li)curLi=ni;else if(curSi===si&&curLi===ni)curLi=li;
  renderEditor();if(curSi>=0)reactivate();
  var movedEl=document.querySelector('.row-block[data-row="'+si+'-'+ni+'"]');
  var otherEl=document.querySelector('.row-block[data-row="'+si+'-'+li+'"]');
  flipFromTops([{el:movedEl,oldTop:oldTopA},{el:otherEl,oldTop:oldTopB}]);
  revealMoved(movedEl);
}
function delLine(si,li){
  saveUndo();
  data[si].lines.splice(li,1);
  sectionLabels=sectionLabels.filter(function(lb){return !(lb.sec===si&&lb.line===li);});
  sectionLabels.forEach(function(lb){if(lb.sec===si&&lb.line>li)lb.line--;});
  if(curSi===si&&curLi===li){curSi=-1;curLi=-1;curPt=-1;curGi=-1;}
  renderEditor();
}
function hasLyricAffixes(obj){
  if(!obj)return false;
  return (Array.isArray(obj.lyricPrefix)&&obj.lyricPrefix.some(Boolean))||
    (Array.isArray(obj.lyricSuffix)&&obj.lyricSuffix.some(Boolean));
}
function maxSegLyricCount(segs){
  var m=0;
  (segs||[]).forEach(function(sg){m=Math.max(m,songLyricKeys(sg).length);});
  return m;
}
function pruneAffixArray(arr){
  if(!Array.isArray(arr))return null;
  var out=arr.map(function(v){return String(v||'');});
  while(out.length&&!out[out.length-1].trim())out.pop();
  return out.some(function(v){return !!v.trim();})?out:null;
}
function toggleAffixBox(key,si,li){
  affixOpenMap[key]=!affixOpenMap[key];
  renderEditor(si,li,true);
}
function toggleLineAffixBox(si,li){
  toggleAffixBox(si+'-'+li,si,li);
}
function buildLyricAffixBox(targetObj,segsArr,si,li,mapKey){
  var box=document.createElement('div');box.className='lyric-affix-box';
  var count=Math.max(
    1,
    maxSegLyricCount(segsArr),
    Array.isArray(targetObj.lyricPrefix)?targetObj.lyricPrefix.length:0,
    Array.isArray(targetObj.lyricSuffix)?targetObj.lyricSuffix.length:0
  );
  var rowsWrap=document.createElement('div');rowsWrap.style.cssText='display:flex;flex-direction:column;gap:4px;';
  box.appendChild(rowsWrap);
  function syncBtn(){
    var btn=document.querySelector('[data-affix-btn="'+mapKey+'"]');
    if(btn)btn.classList.toggle('has-val',hasLyricAffixes(targetObj));
  }
  function updateAffix(field,idx,val){
    var arr=Array.isArray(targetObj[field])?targetObj[field].slice():[];
    while(arr.length<=idx)arr.push('');
    arr[idx]=val;
    var pruned=pruneAffixArray(arr);
    if(pruned)targetObj[field]=pruned;
    else delete targetObj[field];
    syncBtn();
    schedulePreview(si,li);
  }
  function addRow(idx){
    var r=document.createElement('div');r.className='affix-row';
    var tag=document.createElement('span');tag.className='affix-idx';tag.textContent='第'+(idx+1)+'段';
    var pre=document.createElement('input');pre.className='affix-inp';pre.placeholder='词前 如 (齐)1.';
    pre.value=(Array.isArray(targetObj.lyricPrefix)&&targetObj.lyricPrefix[idx])||'';
    pre.oninput=function(){updateAffix('lyricPrefix',idx,this.value);};
    var suf=document.createElement('input');suf.className='affix-inp';suf.placeholder='词尾 如 (接唱第3段)';
    suf.value=(Array.isArray(targetObj.lyricSuffix)&&targetObj.lyricSuffix[idx])||'';
    suf.oninput=function(){updateAffix('lyricSuffix',idx,this.value);};
    r.appendChild(tag);r.appendChild(pre);r.appendChild(suf);
    rowsWrap.appendChild(r);
  }
  for(var i=0;i<count;i++)addRow(i);
  var foot=document.createElement('div');
  var addBtn=document.createElement('button');addBtn.className='btn-add-seg';addBtn.type='button';
  addBtn.textContent='+ 加一段';addBtn.style.marginTop='0';
  addBtn.onclick=function(){addRow(count);count++;};
  foot.appendChild(addBtn);box.appendChild(foot);
  return box;
}
function addPianoTracks(si,li){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||!choralIsMultiPartLine(ln))return;
  saveUndo();
  ln.parts.push({part:'RH',group:'piano',segs:[{chord:'',n:'',lyric:''}]});
  ln.parts.push({part:'LH',group:'piano',segs:[{chord:'',n:'',lyric:''}]});
  renderEditor(si,li);
}
function updateLineBarNo(si,li,val){
  var ln=data[si]&&data[si].lines[li];if(!ln)return;
  var n=parseInt(val,10);
  if(val===''||isNaN(n)||n<=0)delete ln.barNo;
  else ln.barNo=n;
  schedulePreview(si,li);
}
function convertToMultiPart(si,li){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||choralIsMultiPartLine(ln))return;
  saveUndo();
  var baseSegs=(ln.segs&&ln.segs.length)?JSON.parse(JSON.stringify(ln.segs)):[{chord:'',n:'',lyric:''}];
  ln.parts=[
    {part:'S/A',group:'choir',segs:baseSegs},
    {part:'T/B',group:'choir',segs:[{chord:'',n:'',lyric:''}]}
  ];
  delete ln.segs;
  if(curSi===si&&curLi===li)curPt=0;
  renderEditor(si,li);if(curSi>=0)reactivate();
}
function convertToSingleVoice(si,li){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||!choralIsMultiPartLine(ln))return;
  saveUndo();
  var firstSegs=(ln.parts[0]&&Array.isArray(ln.parts[0].segs))?JSON.parse(JSON.stringify(ln.parts[0].segs)):[{chord:'',n:'',lyric:''}];
  ln.segs=firstSegs;
  delete ln.parts;
  if(curSi===si&&curLi===li)curPt=-1;
  renderEditor(si,li);if(curSi>=0)reactivate();
}
function addPartTrack(si,li){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||!choralIsMultiPartLine(ln))return;
  saveUndo();
  var presets=['S1','S/A','T/B','T','B'];
  var used={};ln.parts.forEach(function(p){if(p&&p.part)used[p.part]=1;});
  var nextName='';for(var i=0;i<presets.length;i++){if(!used[presets[i]]){nextName=presets[i];break;}}
  ln.parts.push({part:nextName,group:'choir',segs:[{chord:'',n:'',lyric:''}]});
  renderEditor(si,li);
}
function movePartTrack(si,li,pi,dir){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||!choralIsMultiPartLine(ln))return;
  var np=pi+dir;
  if(np<0||np>=ln.parts.length)return;
  saveUndo();
  var tmp=ln.parts[pi];ln.parts[pi]=ln.parts[np];ln.parts[np]=tmp;
  if(curSi===si&&curLi===li){
    if(curPt===pi)curPt=np;
    else if(curPt===np)curPt=pi;
  }
  renderEditor(si,li);if(curSi>=0)reactivate();
}
function delPartTrack(si,li,pi){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||!choralIsMultiPartLine(ln)||ln.parts.length<=1)return;
  saveUndo();
  ln.parts.splice(pi,1);
  if(curSi===si&&curLi===li){
    if(curPt===pi){curPt=Math.min(pi,ln.parts.length-1);curGi=0;}
    else if(curPt>pi)curPt--;
  }
  renderEditor(si,li);if(curSi>=0)reactivate();
}
function addSeg(si,li,pt){
  var nPt=(typeof pt==='number')?pt:-1;
  getLineSegs(data[si].lines[li],nPt).push({chord:'',n:'',lyric:''});
  renderEditor();
}
function addLabelSeg(si,li){data[si].lines[li].segs.push({label:'Chorus'});renderEditor();}
function delSeg(si,li,gi,pt){
  var nPt=(typeof pt==='number')?pt:-1;
  clearSegSel();
  getLineSegs(data[si].lines[li],nPt).splice(gi,1);
  if(curSi===si&&curLi===li&&curPt===nPt&&curGi>=gi)curGi=Math.max(0,curGi-1);
  renderEditor();
}
/* 格子上下移动一格：同一行内与相邻格子交换；单声部行首/行尾可跨行 */
function moveSegVert(si,li,gi,dir,pt){
  var nPt=(typeof pt==='number')?pt:-1;
  var lines=data[si]&&data[si].lines;
  if(!lines||!lines[li])return;
  var segs=getLineSegs(lines[li],nPt);
  var nli,ngi;
  var swapWith=gi+dir;
  if(swapWith>=0&&swapWith<segs.length){
    // 同行内交换
    saveUndo();
    var tmp=segs[swapWith];segs[swapWith]=segs[gi];segs[gi]=tmp;
    if(curSi===si&&curLi===li&&curPt===nPt){
      if(curGi===gi)curGi=swapWith;
      else if(curGi===swapWith)curGi=gi;
    }
    nli=li;ngi=swapWith;
  }else{
    if(nPt>=0)return;
    // 跨行：行首上移 / 行尾下移
    var ti=li+dir;
    if(ti<0||ti>=lines.length||!Array.isArray(lines[ti].segs))return;
    saveUndo();
    var seg=segs.splice(gi,1)[0];
    if(dir<0){lines[ti].segs.push(seg);ngi=lines[ti].segs.length-1;}
    else{lines[ti].segs.unshift(seg);ngi=0;}
    nli=ti;
    if(curSi===si&&curPt<0){
      if(curLi===li){
        if(curGi===gi){curLi=ti;curGi=ngi;}
        else if(curGi>gi)curGi--;
      }else if(curLi===ti&&dir>0){curGi++;}
    }
  }
  renderEditor();if(curSi>=0)reactivate();
  revealMoved(document.querySelector('.seg-row[data-loc="'+segLocKey(si,nli,ngi,nPt)+'"]'));
}

/* ════════════════════════════════════════
   移动/定位可视反馈：flash + FLIP + 滚动跟随
════════════════════════════════════════ */
function elTop(sel){
  var el=document.querySelector(sel);
  return el?el.getBoundingClientRect().top:null;
}
function flashEl(el){
  if(!el)return;
  el.classList.remove('seg-flash');
  void el.offsetWidth;
  el.classList.add('seg-flash');
  setTimeout(function(){el.classList.remove('seg-flash');},1300);
}
function revealMoved(el){
  if(!el)return;
  flashEl(el);
  // 等 FLIP 过渡（180ms）结束后再跟随滚动，避免按旧位置计算
  setTimeout(function(){
    if(el.isConnected)el.scrollIntoView({block:'nearest',behavior:'smooth'});
  },230);
}
/* FLIP：先记录旧位置，重渲染后反向位移再过渡归零 */
function flipFromTops(items){
  var moved=[];
  items.forEach(function(it){
    if(!it.el||it.oldTop==null)return;
    var d=it.oldTop-it.el.getBoundingClientRect().top;
    if(Math.abs(d)<1)return;
    it.el.style.transition='none';
    it.el.style.transform='translateY('+d+'px)';
    moved.push(it.el);
  });
  if(!moved.length)return;
  requestAnimationFrame(function(){requestAnimationFrame(function(){
    moved.forEach(function(el){
      el.style.transition='transform 180ms ease';
      el.style.transform='';
    });
    setTimeout(function(){
      moved.forEach(function(el){el.style.transition='';el.style.transform='';});
    },240);
  });});
}
/* 预览里直接拖动段落标记：水平拖 = 调整 dx 偏移；原地点击 = 定位编辑行 */
function startLabelDrag(ev,si,li,gi,tag){
  var seg=data[si]&&data[si].lines[li]&&data[si].lines[li].segs[gi];
  if(!seg||!segIsLabelBlock(seg))return;
  ev.preventDefault();
  ev.stopPropagation();
  var startX=ev.clientX, startY=ev.clientY;
  var baseDx=Number(seg.dx)||0, baseDy=Number(seg.dy)||0;
  // 预览可能被 fitPreview 整体缩放，把屏幕位移换算回内容像素
  var scale=1;
  var inner=(tag.closest&&tag.closest('.prev-inner'))||document.querySelector('#previewWrap .prev-inner');
  if(inner&&inner.offsetWidth){
    var ir=inner.getBoundingClientRect();
    if(ir.width)scale=ir.width/inner.offsetWidth;
  }
  var visLeft=parseFloat(tag.style.left)||0;
  var visTop=parseFloat(tag.style.top)||0;
  var baseTop=visTop-baseDy;   // 非严格模式：当前 top 已含 dy，取出基线
  var lineEl=tag.closest?tag.closest('.sw-lline'):null;
  var rowEl=lineEl?lineEl.querySelector('.sw-lrow'):null;
  var invStretch=(rowEl&&rowEl.dataset&&Number(rowEl.dataset.mtInvStretch))||1;
  if(!isFinite(invStretch)||invStretch<=0)invStretch=1;
  var moved=false;
  function delta(e2){return (e2.clientX-startX)/scale;}
  function deltaY(e2){return (e2.clientY-startY)/scale;}
  function onMove(e2){
    var d=delta(e2),dy2=deltaY(e2);
    if(Math.abs(d)>3||Math.abs(dy2)>3)moved=true;
    if(moved){
      tag.style.left=(visLeft+d).toFixed(1)+'px';
      tag.style.top=(visTop+dy2).toFixed(1)+'px';
    }
  }
  function onUp(e2){
    document.removeEventListener('pointermove',onMove);
    document.removeEventListener('pointerup',onUp);
    if(!moved){previewSegClick(si,li,gi);return;}
    var nv=Math.round(baseDx+delta(e2)*invStretch);
    var nvy=STRICT_MODE?Math.round(visTop+deltaY(e2)):Math.round(baseDy+deltaY(e2));
    saveUndo();
    if(nv===0)delete seg.dx;else seg.dx=nv;
    if(nvy===0)delete seg.dy;else seg.dy=nvy;
    renderEditor();
  }
  document.addEventListener('pointermove',onMove);
  document.addEventListener('pointerup',onUp);
}
function startFreeLabelDrag(ev,idx,tag){
  var item=sectionLabels[idx];
  if(!item)return;
  ev.preventDefault();
  ev.stopPropagation();
  var startX=ev.clientX,startY=ev.clientY;
  var inner=(tag.closest&&tag.closest('.prev-inner'))||document.querySelector('#previewWrap .prev-inner');
  var scale=1;
  if(inner&&inner.offsetWidth){
    var ir0=inner.getBoundingClientRect();
    if(ir0.width)scale=ir0.width/inner.offsetWidth;
  }
  var baseLeft=parseFloat(tag.style.left)||0;
  var baseTop=parseFloat(tag.style.top)||0;
  var moved=false;
  function onMove(e2){
    var dx=(e2.clientX-startX)/scale,dy=(e2.clientY-startY)/scale;
    if(Math.abs(dx)>3||Math.abs(dy)>3)moved=true;
    if(moved){
      tag.style.left=(baseLeft+dx).toFixed(1)+'px';
      tag.style.top=(baseTop+dy).toFixed(1)+'px';
    }
  }
  function cleanup(){
    document.removeEventListener('pointermove',onMove);
    document.removeEventListener('pointerup',onUp);
    document.removeEventListener('pointercancel',cleanup);
  }
  function onUp(e2){
    cleanup();
    if(!moved){
      freeLabelsOpen=true;
      renderFreeLabelsPanel();
      var rowEl=document.querySelector('.free-label-row[data-fl-idx="'+idx+'"]');
      if(rowEl){rowEl.scrollIntoView({block:'nearest',behavior:'smooth'});flashEl(rowEl);}
      return;
    }
    var scope=document.querySelector('#previewWrap .sw-pages-host')||inner;
    var tr=tag.getBoundingClientRect();
    var rows=scope?scope.querySelectorAll('.sw-lrow[data-sec-idx][data-line-idx]'):[];
    var bestRow=null,bestDist=Infinity,i;
    var preferLower=item.style!=='jump';
    var tagAnchorY=preferLower?tr.bottom:tr.top;
    for(i=0;i<rows.length;i++){
      var r=rows[i],rr=r.getBoundingClientRect();
      if(!rr.width&&!rr.height)continue;
      var dist=tagAnchorY<rr.top?(rr.top-tagAnchorY):(tagAnchorY>rr.bottom?(tagAnchorY-rr.bottom):0);
      if(dist<bestDist||(Math.abs(dist-bestDist)<0.5&&preferLower)){
        bestDist=dist;bestRow=r;
      }
    }
    var newSec=item.sec||0,newLine=item.line||0,newX=item.x||0,newDy=item.dy||0;
    if(bestRow){
      newSec=Math.max(0,parseInt(bestRow.getAttribute('data-sec-idx'),10)||0);
      newLine=Math.max(0,parseInt(bestRow.getAttribute('data-line-idx'),10)||0);
      var span=measureRowContentSpan(bestRow);
      if(span&&span.rect){
        newX=Math.round((((tr.left-span.rect.left)/span.scale-span.originX)/span.spanW)*10000)/10000;
        newDy=Math.round((tr.top-span.rect.top)/span.scale);
      }
    }
    saveUndo();
    item.sec=newSec;item.line=newLine;item.x=newX;item.dy=newDy;
    renderFreeLabelsPreview(scope);
    layoutFreeSectionLabels(scope);
    renderFreeLabelsPanel();
    scheduleCode();
    mtDraftSaveSoon();
  }
  document.addEventListener('pointermove',onMove);
  document.addEventListener('pointerup',onUp);
  document.addEventListener('pointercancel',cleanup);
}
function renderFreeLabelsPreview(inner){
  if(!inner)return;
  inner.querySelectorAll('.sec-free-host,.sec-free-layer').forEach(function(el){el.remove();});
  if(!sectionLabels.length)return;
  var lines=inner.querySelectorAll('.sw-lline');
  if(!lines.length)return;
  var byKey={},bySec={},i,lineEl,si,li;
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
  sectionLabels.forEach(function(item,idx){
    var norm=normalizeSectionLabelItem(item);
    if(!norm)return;
    var target=byKey[norm.sec+'-'+norm.line];
    if(!target){
      var secList=bySec[norm.sec];
      if(secList&&secList.length){
        var best=secList[0],bestD=Math.abs(secList[0].li-norm.line),k,d;
        for(k=1;k<secList.length;k++){
          d=Math.abs(secList[k].li-norm.line);
          if(d<bestD){best=secList[k];bestD=d;}
        }
        target=best.el;
      }else{
        target=lines[Math.min(lines.length-1,Math.max(0,norm.line))];
      }
    }
    if(!target)return;
    target.style.position='relative';
    var host=target.querySelector('.sec-free-host');
    if(!host){
      host=document.createElement('div');
      host.className='sec-free-host';
      host.setAttribute('aria-hidden','true');
      host.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:6;';
      target.appendChild(host);
    }
    var tag=createFreeSectionLabelEl(norm);
    if(!tag)return;
    tag.title='按住自由拖动到任意位置 · 点击定位编辑栏';
    tag.addEventListener('pointerdown',function(ev){startFreeLabelDrag(ev,idx,tag);});
    host.appendChild(tag);
  });
}
/* 预览点击 → 编辑区定位 */
function previewSegClick(si,li,gi){
  var seg=data[si]&&data[si].lines[li]&&data[si].lines[li].segs&&data[si].lines[li].segs[gi];
  if(!seg)return;
  if(!segIsLabelBlock(seg))focusSeg(si,li,gi,true,-1);
  var row=document.querySelector('.seg-row[data-loc="'+segLocKey(si,li,gi,-1)+'"]');
  if(row){
    row.scrollIntoView({block:'center',behavior:'smooth'});
    flashEl(row);
  }
}
function previewPartClick(si,li,partIdx){
  var ln=data[si]&&data[si].lines[li];
  if(!ln||!ln.parts||!ln.parts[partIdx])return;
  var pt=(typeof partIdx==='number')?partIdx:0;
  var segs=getLineSegs(ln,pt);
  if(segs.length&&!segIsLabelBlock(segs[0]))focusSeg(si,li,0,true,pt);
  var trk=document.querySelector('.part-track[data-part="'+si+'-'+li+'-'+pt+'"]')||document.querySelector('.row-block[data-row="'+si+'-'+li+'"]');
  if(trk){
    trk.scrollIntoView({block:'center',behavior:'smooth'});
    flashEl(trk);
  }
}

/* ════════════════════════════════════════
   编辑器内搜索定位
════════════════════════════════════════ */
var segSearchTerm='';
var segSearchHits=[];
var segSearchIdx=-1;
var segSearchTimer=null;
function segSearchCollect(){
  segSearchHits=[];
  var t=segSearchTerm.toLowerCase();
  if(!t)return;
  function has(v){return typeof v==='string'&&v.toLowerCase().indexOf(t)>=0;}
  data.forEach(function(sec,si){
    if(has(sec.name))segSearchHits.push({type:'sec',si:si});
    sec.lines.forEach(function(line,li){
      var checkList=function(list,pt){
        (list||[]).forEach(function(seg,gi){
          var hit=segIsLabelBlock(seg)
            ?has(seg.label)
            :(songLyricRows(seg).some(has)||has(seg.chord)||has(seg.n));
          if(hit)segSearchHits.push({type:'seg',si:si,li:li,pt:pt,gi:gi});
        });
      };
      if(choralIsMultiPartLine(line)){
        line.parts.forEach(function(p,pi){
          if(has(p.part))segSearchHits.push({type:'seg',si:si,li:li,pt:pi,gi:0});
          checkList(p.segs,pi);
        });
      }else{
        checkList(line.segs,-1);
      }
    });
  });
}
function segSearchHitEl(h){
  if(!h)return null;
  if(h.type==='sec')return document.querySelector('.sec-block[data-si="'+h.si+'"] .sec-head');
  var pt=(typeof h.pt==='number')?h.pt:-1;
  return document.querySelector('.seg-row[data-loc="'+segLocKey(h.si,h.li,h.gi,pt)+'"]');
}
function segSearchMark(){
  document.querySelectorAll('.seg-hit,.seg-hit-cur').forEach(function(el){
    el.classList.remove('seg-hit');el.classList.remove('seg-hit-cur');
  });
  segSearchHits.forEach(function(h,i){
    var el=segSearchHitEl(h);
    if(el)el.classList.add(i===segSearchIdx?'seg-hit-cur':'seg-hit');
  });
  var cnt=document.getElementById('segSearchCount');
  if(cnt)cnt.textContent=segSearchTerm?(segSearchHits.length?(segSearchIdx+1)+'/'+segSearchHits.length:'0/0'):'';
}
function segSearchJump(){
  var h=segSearchHits[segSearchIdx];
  segSearchMark();
  if(!h)return;
  if(h.type==='seg'){
    var pt=(typeof h.pt==='number')?h.pt:-1;
    var seg=data[h.si]&&data[h.si].lines[h.li]&&getLineSegs(data[h.si].lines[h.li],pt)[h.gi];
    if(seg&&!segIsLabelBlock(seg))focusSeg(h.si,h.li,h.gi,true,pt);
  }
  var el=segSearchHitEl(h);
  if(el)el.scrollIntoView({block:'center',behavior:'smooth'});
}
function segSearchStep(d){
  if(!segSearchTerm)return;
  segSearchCollect();
  var len=segSearchHits.length;
  if(!len){segSearchIdx=-1;segSearchMark();return;}
  segSearchIdx=((segSearchIdx+d)%len+len)%len;
  segSearchJump();
}
function segSearchNext(){segSearchStep(1);}
function segSearchPrev(){segSearchStep(-1);}
function segSearchClear(){
  segSearchTerm='';segSearchHits=[];segSearchIdx=-1;
  var inp=document.getElementById('segSearchInput');
  if(inp)inp.value='';
  segSearchMark();
}
/* renderEditor 重建 DOM 后按当前搜索词重新标注 */
function segSearchRefresh(){
  if(!segSearchTerm)return;
  segSearchCollect();
  if(segSearchIdx>=segSearchHits.length)segSearchIdx=segSearchHits.length?0:-1;
  segSearchMark();
}
function initSegSearch(){
  var inp=document.getElementById('segSearchInput');
  if(!inp)return;
  inp.addEventListener('input',function(){
    if(segSearchTimer)clearTimeout(segSearchTimer);
    segSearchTimer=setTimeout(function(){
      segSearchTerm=inp.value.trim();
      segSearchIdx=segSearchTerm?0:-1;
      segSearchCollect();
      if(!segSearchHits.length)segSearchIdx=-1;
      segSearchJump();
    },150);
  });
  inp.addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();if(e.shiftKey)segSearchPrev();else segSearchNext();return;}
    if(e.key==='Escape'){e.preventDefault();segSearchClear();inp.blur();return;}
  });
}

/* ════════════════════════════════════════
   音符渲染
════════════════════════════════════════ */
/* 导航记号可与任意小节线组合：写法 = 小节线token + 记号名 连写，如 ||coda、:|fine、|:|segno。
   单写 coda/dc/... 时用各自的默认小节线（向后兼容）。不用正则(musictool 模板内禁反斜杠)。 */
/* ==== SA-CONFORMANCE-REGION-B-BEGIN ==== see region A note ==== */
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
/* ==== SA-CONFORMANCE-REGION-B-END ==== */
function makeBarline(tok){
  var _bn=barNavOf(tok),bar=_bn.bar,nav=_bn.nav;
  var o=document.createElement('span');o.className='jp-bar';
  var top=document.createElement('span');top.className='jp-bar-top';o.appendChild(top);
  var mid=document.createElement('span');mid.className='jp-bar-mid';
  function thin(){var l=document.createElement('span');l.className='jb-thin jp-bar-stroke';return l;}
  function thick(){var l=document.createElement('span');l.className='jb-thick jp-bar-stroke';return l;}
  function gap(px){var g=document.createElement('span');g.style.width=px+'px';g.style.flexShrink='0';return g;}
  function dots(){var d=document.createElement('span');d.className='jb-dots';var d1=document.createElement('span');d1.className='jb-dot';var d2=document.createElement('span');d2.className='jb-dot';d.appendChild(d1);d.appendChild(d2);return d;}
  if(bar==='|'){mid.appendChild(thin());}
  else if(bar==='||'){mid.appendChild(thin());mid.appendChild(gap(2));mid.appendChild(thin());}
  else if(bar==='||/'||bar==='|]'){mid.appendChild(thin());mid.appendChild(gap(2));mid.appendChild(thick());}
  else if(bar==='|:'){mid.appendChild(thick());mid.appendChild(gap(1.5));mid.appendChild(thin());mid.appendChild(gap(3));mid.appendChild(dots());}
  else if(bar===':|'){mid.appendChild(dots());mid.appendChild(gap(3));mid.appendChild(thin());mid.appendChild(gap(1.5));mid.appendChild(thick());}
  else if(bar==='|:|'){mid.appendChild(dots());mid.appendChild(gap(3));mid.appendChild(thin());mid.appendChild(gap(1.5));mid.appendChild(thick());mid.appendChild(gap(2));mid.appendChild(thick());mid.appendChild(gap(1.5));mid.appendChild(thin());mid.appendChild(gap(3));mid.appendChild(dots());}
  else if(nav==='coda'||nav==='segno'){mid.appendChild(thin());}
  o.appendChild(mid);
  var bot=document.createElement('span');bot.className='jp-bar-bot';o.appendChild(bot);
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

/* ── 导航记号挂在音符正上方：写法 = 星号 + 记号名，如 1 *coda、3_ *segno ──
   与小节线写法(||coda / :|fine)并存；星号前缀这一档不画小节线、不占音位（isDualAtom 已判 false，
   所以 chord/lyric 不用补 @）。记号用绝对定位挂在前一个音符上，不参与布局 → 不会把行撑高。
   注意：本文件这段在 srcdoc 模板字符串里，注释中绝对不能出现反引号，否则模板会提前终止。 */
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
  el.style.right='-5px';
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
function styleJpDashLineEl(el){
  if(!el)return;
  el.style.position='absolute';
  el.style.left='0.22em';
  el.style.right='0.22em';
  el.style.top='52.5%';
  el.style.height='1.5px';
  el.style.transform='translateY(-50%)';
  el.style.background='currentColor';
  el.style.borderRadius='2px';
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
function getVoltaStartLabel(nStr){
  if(!nStr)return '';
  var m=nStr.match(/\\[v:([^\\]\\s]+)\\]/);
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
    var fk=tok==='sp___'?'0___':tok==='sp__'?'0__':tok==='sp_'?'0_':'0';
    var el=parseJpToken(fk);
    el.className+=' jp-sp';
    var ns=el.querySelector('.jp-num')||el.querySelector('.jp-plain-sym');
    if(ns)ns.style.visibility='hidden';
    return el;
  }
  var zm=tok.match(/^(0·?)(_*)$/);
  if(zm){
    var w=document.createElement('span');w.className='jp-wrap';
    var td=document.createElement('span');td.className='jp-dot-top';w.appendChild(td);
    var lw=document.createElement('span');lw.className='jp-lines-wrap';
    var nr=document.createElement('span');nr.className='jp-num-row';
    var ns=document.createElement('span');ns.className='jp-num';ns.textContent='0';styleJpNumEl(ns);nr.appendChild(ns);
    if(zm[1].indexOf('·')>-1){var ag=document.createElement('span');ag.className='jp-aug';ag.textContent='·';styleJpAugEl(ag);ns.appendChild(ag);}
    var ul=zm[2].length;
    lw.appendChild(nr);
    if(ul>=1)lw.appendChild(makeJpUnderlineLine(1));
    if(ul>=2)lw.appendChild(makeJpUnderlineLine(2));
    if(ul>=3)lw.appendChild(makeJpUnderlineLine(3));
    w.appendChild(lw);
    var bd=document.createElement('span');bd.className='jp-dot-bot';w.appendChild(bd);
    return w;
  }
  var num=tok,isH=0,isL=0,isDot=false,ul=0;
  if(num.slice(-3)==='___'){ul=3;num=num.slice(0,-3);}
  else if(num.slice(-2)==='__'){ul=2;num=num.slice(0,-2);}
  else if(num.slice(-1)==='_'){ul=1;num=num.slice(0,-1);}
  if(num.indexOf('·')>-1){isDot=true;num=num.replace(/·/g,'');}
  var hm=num.match(/^(.+?)('+)$/);if(hm){isH=hm[2].length;num=hm[1];}
  var lm=num.match(/^(.+?)(,+)$/);if(lm){isL=lm[2].length;num=lm[1];}
  var acc='';
  var am=num.match(/^([#b\u266f\u266d\u266e=])([0-7])$/);
  if(am){acc=am[1]==='#'?'\u266f':am[1]==='b'?'\u266d':am[1]==='='?'\u266e':am[1];num=am[2];}
  var w=document.createElement('span');w.className='jp-wrap'+(acc?' has-acc':'')+(ul===3&&isL>0?(isL>=2?' jp-u3-low2':' jp-u3-low1'):'');
  if(acc)w.style.minWidth='1.35em';
  var td=document.createElement('span');td.className='jp-dot-top';setDots(td,isH>=2?2:isH);w.appendChild(td);
  var lw=document.createElement('span');lw.className='jp-lines-wrap';
  var nr=document.createElement('span');nr.className='jp-num-row';
  if(acc){var ac=document.createElement('span');ac.className='jp-acc';ac.textContent=acc;styleJpAccEl(ac);nr.appendChild(ac);}
  var ns=document.createElement('span');ns.className='jp-num';ns.textContent=num;styleJpNumEl(ns);nr.appendChild(ns);
  if(isDot){var ag=document.createElement('span');ag.className='jp-aug';ag.textContent='·';styleJpAugEl(ag);ns.appendChild(ag);}
  lw.appendChild(nr);
  if(ul>=1)lw.appendChild(makeJpUnderlineLine(1));
  if(ul>=2)lw.appendChild(makeJpUnderlineLine(2));
  if(ul>=3)lw.appendChild(makeJpUnderlineLine(3));
  w.appendChild(lw);
  var bd=document.createElement('span');bd.className='jp-dot-bot';setDots(bd,isL>=2?2:isL);w.appendChild(bd);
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
  // tie 之间及 tie 与 tuplet 之间只算内部重叠（共享端点=同层，链式弧并排）；圆滑线组与 tie 相接即算重叠
  function overlaps(a,b){
    if(a.kind==='tie'&&b.kind==='tie')return a.start<b.end&&b.start<a.end;
    if((a.kind==='tie'&&b.isTuplet)||(b.kind==='tie'&&a.isTuplet))return a.start<b.end&&b.start<a.end;
    return a.start<=b.end&&b.start<=a.end;
  }
  // 先放全部 ~（窄→宽），再放组（窄→宽）：组永远压在与其重叠的 ~ 之上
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
  var div=document.createElement('div');div.className='p-n';
  var headTimeSign=normalizeTimeSignValue(opts.inlineTimeSign||'');
  if(headTimeSign)div.appendChild(makeTimeSignature(headTimeSign));
  if(!nStr||!nStr.trim())return div;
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
    if(/^\\{(3|5)$/.test(tk))return false;
    if(extractInlineTimeSignToken(tk))return false;
    if(/^\\[v:(.+)\\]$/.test(tk))return false;
    return true;
  }
  var rawToks=nStr.trim().split(/\\s+/),toks=[],ti=0;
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
      if(t==='[v1'||t==='[v2'||t===']v'||/^\\[v:(.+)\\]$/.test(t)){i++;continue;} // 跨格volta由renderPreview层处理
      var tm=t.match(/^\\{(3|5)$/);if(tm){var tn=parseInt(tm[1],10);var tp=makeTuplet(tn);i++;renderSlice(tp,'}');parent.appendChild(tp);continue;}
      if(t==='}'||t===')'){i++;continue;}
      appendRenderedTok(parent,t);i++;
    }
  }
  var i=0;
  renderSlice(div,null);
  if(hasTie&&typeof requestAnimationFrame==='function'){
    requestAnimationFrame(function(){layoutJpArcs(div);});
  }
  return div;
}
var MT_A4_RATIO=297/210;
var MT_SPREAD_MAX=0.9;
var MT_STRETCH_MAX=1.6;
var MT_STRETCH_RATIO=0.45;
var MT_SHORT_MAX_SCALE=3.25;
function mtCollectHeaderSong(){
  function val(id){return (document.getElementById('meta-'+id)||{}).value||'';}
  var bpmRaw=parseInt(val('bpm'),10);
  return {
    title:val('title'),
    titleEn:val('titleEn'),
    artist:val('artist'),
    sub:val('sub'),
    lyricist:val('lyricist'),
    composer:val('composer'),
    origKey:val('key')||'C',
    timeSign:(typeof normalizeTimeSignValue==='function'?normalizeTimeSignValue(val('timesign')):val('timesign'))||'4/4',
    bpm:isFinite(bpmRaw)&&bpmRaw>0?bpmRaw:0
  };
}
function songCreditLines(song){
  var lyricist=String((song&&song.lyricist)||'').trim(),composer=String((song&&song.composer)||'').trim();
  if(lyricist&&lyricist===composer)return ['词曲：'+lyricist];
  return [lyricist?'作词：'+lyricist:'',composer?'作曲：'+composer:''].filter(Boolean);
}
function exportTextLines(ctx,text,width){
  var lines=[],line='',chars=Array.from(String(text||'')),LF=String.fromCharCode(10);
  for(var i=0;i<chars.length;i++){
    var ch=chars[i];
    if(ch===LF||ctx.measureText(line+ch).width>width){if(line)lines.push(line);line=ch===LF?'':ch;}
    else line+=ch;
  }
  if(line)lines.push(line);
  return lines;
}
function computeA4HeaderMetrics(song,titleFallback,isOriginalImage,measureCtx,opts){
  song=song||{};
  opts=opts||{};
  var pageIndex=Math.max(0,opts.pageIndex|0);
  var totalPages=Math.max(1,opts.totalPages|0);
  var compact=!isOriginalImage&&totalPages>1&&pageIndex>0;
  var pageLabel=totalPages>1?((pageIndex+1)+' / '+totalPages):'';
  if(compact){
    return {compact:true,title:String(song.title||titleFallback||''),center:[],authors:[],sideGap:0,lastCenterY:48,metadataY:48,headerHeight:96,footerHeight:112,pageLabel:pageLabel};
  }
  var ctx=measureCtx;
  if(!ctx){
    if(!computeA4HeaderMetrics._ctx){
      var c=document.createElement('canvas');
      computeA4HeaderMetrics._ctx=c.getContext('2d');
    }
    ctx=computeA4HeaderMetrics._ctx;
  }
  var center=[],centerY=60;
  var headingRows=isOriginalImage?[]:[
    [song.title||titleFallback||'','700 58px "Noto Serif SC","Songti SC",serif',70,'title'],
    [song.titleEn,'500 30px "Noto Sans SC",sans-serif',40,'en'],
    [song.artist,'500 27px "Noto Sans SC","PingFang SC",sans-serif',38,'artist'],
    [song.sub,'400 24px "Noto Sans SC","PingFang SC",sans-serif',32,'sub']
  ];
  for(var r=0;r<headingRows.length;r++){
    var text=headingRows[r][0],font=headingRows[r][1],height=headingRows[r][2],kind=headingRows[r][3];
    if(!text)continue;
    if(ctx)ctx.font=font;
    var lines=ctx?exportTextLines(ctx,text,2000-240):[String(text)];
    for(var j=0;j<lines.length;j++){center.push({text:lines[j],font:font,y:centerY,kind:kind});centerY+=height;}
  }
  if(ctx)ctx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
  var authors=[];
  songCreditLines(song).forEach(function(line){
    var wrapped=ctx?exportTextLines(ctx,line,650):[line];
    for(var k=0;k<wrapped.length;k++)authors.push(wrapped[k]);
  });
  var sideGap=36,lastCenterY=center.length?center[center.length-1].y:60;
  var leftRows=song.bpm?2:1,sideRows=Math.max(leftRows,authors.length,1);
  var metadataY=Math.max(66,lastCenterY-(sideRows-1)*sideGap);
  var sideBottomY=metadataY+(sideRows-1)*sideGap;
  var headerHeight=isOriginalImage?40:Math.max(lastCenterY,sideBottomY)+48;
  return {compact:false,title:String(song.title||titleFallback||''),center:center,authors:authors,sideGap:sideGap,lastCenterY:lastCenterY,metadataY:metadataY,headerHeight:headerHeight,footerHeight:112,pageLabel:pageLabel};
}
function mtPartitionLines(items,opts){
  opts=opts||{};
  var n=Array.isArray(items)?items.length:0;
  if(!n)return [];
  var page1AvailH=Math.max(1,Number(opts.page1AvailH)||2400);
  var contAvailH=Math.max(1,Number(opts.contAvailH)||page1AvailH);
  var forceAuto=!!opts.auto;
  var explicitGroups=[],cur=[];
  for(var i=0;i<n;i++){
    if(i>0&&items[i]&&items[i].pageBreak){
      if(cur.length)explicitGroups.push(cur);
      cur=[i];
    }else{
      cur.push(i);
    }
  }
  if(cur.length)explicitGroups.push(cur);
  function measureSliceH(indices,startIdx,endIdx){
    var sum=0;
    for(var k=startIdx;k<endIdx;k++){
      var it=items[indices[k]]||{};
      var h=Math.max(0,Number(it.height)||0);
      if(k===startIdx){
        sum+=h;
        if(it.secHeadH&&!it.secHeadIncluded)sum+=Number(it.secHeadH)||0;
      }else{
        sum+=h+(it.secGap?(Number(it.secGap)||0):0);
      }
    }
    return sum;
  }
  function splitGroupAuto(group,firstAvailH){
    var totalH=measureSliceH(group,0,group.length);
    if(totalH<=firstAvailH||group.length<=1)return [group.slice()];
    var remH=Math.max(0,totalH-firstAvailH);
    var estPages=1+Math.ceil(remH/contAvailH);
    var pages=[],pos=0;
    while(pos<group.length){
      var pIdx=pages.length;
      var avail=(pIdx===0)?firstAvailH:contAvailH;
      var pagesLeft=Math.max(1,estPages-pIdx);
      if(pagesLeft<=1&&measureSliceH(group,pos,group.length)<=avail){
        pages.push(group.slice(pos));
        break;
      }
      var restH=measureSliceH(group,pos,group.length);
      var target=Math.min(avail,restH/pagesLeft);
      var maxCut=pos+1;
      for(var j=pos;j<group.length;j++){
        if(j===pos||measureSliceH(group,pos,j+1)<=avail)maxCut=j+1;
        else break;
      }
      if(maxCut>=group.length){pages.push(group.slice(pos));break;}
      var secCut=-1,secDist=Infinity,nearCut=maxCut,nearDist=Infinity;
      for(var c=pos+1;c<=maxCut;c++){
        var ch=measureSliceH(group,pos,c),dist=Math.abs(ch-target);
        if(dist<nearDist){nearDist=dist;nearCut=c;}
        if(items[group[c]]&&items[group[c]].secStart&&ch>=Math.min(target*0.62,avail*0.55)&&dist<secDist){secDist=dist;secCut=c;}
      }
      var bestCut=(secCut>pos)?secCut:nearCut;
      if(bestCut>=group.length)bestCut=maxCut;
      if(group.length-bestCut===1&&bestCut-pos>=3){
        if(measureSliceH(group,pos,group.length)<=avail)bestCut=group.length;
        else bestCut=bestCut-1;
      }
      pages.push(group.slice(pos,bestCut));
      pos=bestCut;
    }
    return pages;
  }
  var result=[];
  for(var g=0;g<explicitGroups.length;g++){
    var grp=explicitGroups[g];
    var avail=(result.length===0)?page1AvailH:contAvailH;
    if(forceAuto||measureSliceH(grp,0,grp.length)>avail){
      var sub=splitGroupAuto(grp,avail);
      for(var s=0;s<sub.length;s++)result.push(sub[s]);
    }else{
      result.push(grp);
    }
  }
  return result;
}
function ensureScorePageCss(){
  if(typeof document==='undefined'||!document.head)return;
  if(document.getElementById('mt-a4-page-css'))return;
  var st=document.createElement('style');
  st.id='mt-a4-page-css';
  var chip='',i,h;
  for(i=0;i<12;i++){
    h=chordStyleHue(i);
    chip+='.sw-page .p-chord .chord-chip.chord-pc'+i+'{color:hsl('+h+',90%,20%);}';
  }
  st.textContent=[
    '.sw-pages-host{position:relative;width:100%;}',
    '.sw-page-foot-pagenum{position:absolute;right:64px;top:51px;transform:translateY(-50%);font-size:24px;font-weight:500;line-height:1;color:#51483f;white-space:nowrap;}',
    '.sw-page{position:relative;box-sizing:border-box;margin:0 0 14px;overflow:hidden;font-family:Inter,"Noto Sans SC",-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;',
    'background:#f7f4ee;color:#241C17;border:1px solid #E9E0D8;border-radius:8px;',
    '--bg:#f7f4ee;--ink:#241C17;--ink2:#6F655D;--ink3:#9A8F85;--border:#E1D8CE;--accent2:#934A1B;',
    '--ly2:#123577;--ly3:#0c442d;--ly4:#4e1d68;--lyric-extra-lightness:29%;}',
    'html[data-resolved-theme="dark"] .sw-page{background:#f4efe7;box-shadow:0 12px 32px rgba(0,0,0,.24);}',
    '@media (prefers-color-scheme:dark){html:not([data-resolved-theme="light"]) .sw-page{background:#f4efe7;box-shadow:0 12px 32px rgba(0,0,0,.24);}}',
    '.sw-page>.sw-lb{background:transparent !important;position:relative;z-index:1;padding:4px 12px 12px 12px;box-sizing:border-box;}',
    '.sw-page *,.sw-page *::before,.sw-page *::after{letter-spacing:0 !important;}',
    '.sw-page .p-lyric{font-weight:500;text-shadow:none;}',
    '.sw-page .p-lyric.bold{font-weight:600;}',
    '.sw-page .prev-volta::before{border-top-color:var(--ink);border-left-color:var(--ink);opacity:0.5;}',
    '.sw-page .prev-volta.closed::before{border-right-color:var(--ink);}',
    '.sw-page .prev-volta::after{color:var(--ink);opacity:0.65;font-family:"DM Mono",monospace;line-height:1;}',
    '.sw-page .jp-volta::before{border-top-color:var(--ink);border-left-color:var(--ink);opacity:0.5;}',
    '.sw-page .jp-volta.v-close::before{border-right-color:var(--ink);}',
    '.sw-page .jp-volta::after{color:var(--ink);opacity:0.65;font-family:"DM Mono",monospace;}',
    '.sw-page :is(.prev-volta,.jp-volta)[data-verse]::before{opacity:.85;}',
    '.sw-page :is(.prev-volta,.jp-volta)[data-verse]::after{opacity:1;}',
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
    '.sw-page .sw-lb.sw-a4-tight .p-lyric{line-height:1.12;}',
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
    '.sw-page .sw-lb.sw-a4-tight .ch-ly-cell{line-height:1.06;padding-bottom:0;}'
  ].join('')+chip;
  document.head.appendChild(st);
}
function spreadScoreLines(lbDiv,slack){
  var lines=lbDiv.querySelectorAll('.sw-lline');
  var n=lines.length,i;
  for(i=0;i<n;i++)lines[i].style.paddingBottom='';
  if(n<2||!(slack>1))return 0;
  var sum=0;
  for(i=0;i<n;i++)sum+=lines[i].offsetHeight||0;
  var avg=sum/n;
  if(!(avg>0))return 0;
  var gaps=n-1;
  var per=Math.min(slack/gaps,avg*MT_SPREAD_MAX);
  if(!(per>0.5))return 0;
  for(i=0;i<gaps;i++)lines[i].style.paddingBottom=per.toFixed(2)+'px';
  return per*gaps;
}
function fillScoreHeight(lbDiv,base,target){
  if(!(target-base>1))return base;
  spreadScoreLines(lbDiv,target-base);
  var got=lbDiv.scrollHeight||base;
  var over=got-target;
  if(over>0.5){
    spreadScoreLines(lbDiv,target-base-over);
    got=lbDiv.scrollHeight||base;
  }
  return got;
}
function measureNaturalScore(lbDiv){
  var maxW=0;
  lbDiv.querySelectorAll('.sw-lrow').forEach(function(row){
    var prevDisp=row.style.display,prevW=row.style.width;
    row.style.display='inline-flex';row.style.width='max-content';
    var rw=Math.max(row.scrollWidth,row.offsetWidth);
    if(rw>maxW)maxW=rw;
    row.style.display=prevDisp;row.style.width=prevW;
  });
  if(!maxW)return null;
  var naturalWidth=maxW+24;
  lbDiv.style.width=naturalWidth+'px';
  var naturalHeight=lbDiv.scrollHeight;
  if(!naturalHeight)return null;
  return {width:naturalWidth,height:naturalHeight};
}
function relayoutRowExtras(lbDiv,choralTargetW){
  if(STRICT_MODE){
    lbDiv.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
  }else{
    var sl=lbDiv.querySelectorAll('.sec-label-holder');
    Array.prototype.forEach.call(sl,function(h){if(h.cecpPlaceSecLabel)h.cecpPlaceSecLabel();});
  }
  layoutStrictArcsAll(lbDiv);
  positionVoltaRails(lbDiv);
  choralLayoutExtras(lbDiv,choralTargetW>0?{targetWidth:choralTargetW}:undefined);
  return lbDiv.scrollHeight||0;
}
function resetScoreFit(lbDiv,pageEl){
  choralResetLayout(lbDiv);
  lbDiv.style.transform='';
  lbDiv.style.transformOrigin='';
  lbDiv.style.width='';
  lbDiv.style.marginBottom='';
  lbDiv.style.padding='4px 12px 12px 12px';
  lbDiv.style.boxSizing='border-box';
  lbDiv.classList.remove('sw-a4-tight','sw-a4-short-x');
  secLabelsReset(lbDiv);
  resetFreeSectionLabels(lbDiv);
  lbDiv.querySelectorAll('.sw-lline').forEach(function(l){l.style.paddingBottom='';});
  if(pageEl){pageEl.style.width='';pageEl.style.height='';pageEl.style.overflow='hidden';}
  justifyScoreRowsClear(lbDiv);
}
var mtFitFrame=0,mtSectionMetaCache=[];
function fitPreview(){
  if(mtFitFrame)return;
  mtFitFrame=requestAnimationFrame(fitPreviewNow);
}
function mtCreatePageShell(contentInner,isExtra){
  var pg=document.createElement('div');
  pg.className='sw-page'+(isExtra?' sw-page-extra':'');
  var head=document.createElement('div');
  head.className='sw-page-head score-meta-preview';
  var foot=document.createElement('div');
  foot.className='sw-page-foot';foot.setAttribute('aria-hidden','true');
  var f1=document.createElement('div');f1.className='sw-page-foot-1';f1.textContent='YuEn 制谱｜依据原版音频及歌谱整理';
  var f2=document.createElement('div');f2.className='sw-page-foot-2';f2.textContent='仅供非商业使用 · 请勿转载或翻印';
  foot.appendChild(f1);foot.appendChild(f2);
  pg.appendChild(head);pg.appendChild(contentInner);pg.appendChild(foot);
  return pg;
}
function mtApplyHeaderFoot(pageEl,inner,hdr,metaSong,pScale,sidePad2000){
  if(!pageEl)return;
  var headEl=pageEl.querySelector('.sw-page-head');
  if(!headEl){
    headEl=document.createElement('div');
    headEl.className='sw-page-head score-meta-preview';
    pageEl.insertBefore(headEl,inner);
  }
  var pgRect=pageEl.getBoundingClientRect();
  var rowRects=Array.prototype.slice.call(inner.querySelectorAll('.sw-lrow')).map(function(r){return r.getBoundingClientRect();}).filter(function(b){return b.width>0;});
  var minL=Infinity,maxR=-Infinity;
  rowRects.forEach(function(b){if(b.left<minL)minL=b.left;if(b.right>maxR)maxR=b.right;});
  var scoreLeft2000=rowRects.length?Math.min(220,Math.max(40,(minL-pgRect.left)/pScale)):sidePad2000;
  var scoreRight2000=rowRects.length?Math.min(220,Math.max(40,(pgRect.right-maxR)/pScale)):sidePad2000;
  var keyText=['1='+metaSong.origKey,metaSong.timeSign||''].filter(Boolean).join('   ');
  headEl.style.cssText='';
  headEl.innerHTML='';
  headEl.style.height=hdr.headerHeight+'px';
  headEl.style.transform='scale('+pScale+')';
  if(hdr.compact){
    var cTitle=document.createElement('div');
    cTitle.className='sw-page-head-left sw-page-head-cont-title';
    cTitle.textContent=hdr.title||'';
    cTitle.style.cssText='left:'+scoreLeft2000.toFixed(1)+'px;top:'+hdr.metadataY+'px;font-size:28px;font-weight:700;font-family:"Noto Serif SC","Songti SC",serif;';
    headEl.appendChild(cTitle);
    var cRight=document.createElement('div');
    cRight.className='sw-page-head-right sw-page-head-page-num';
    cRight.textContent=[keyText,hdr.pageLabel].filter(Boolean).join('   ·   ');
    cRight.style.right=scoreRight2000.toFixed(1)+'px';
    cRight.style.top=hdr.metadataY+'px';
    headEl.appendChild(cRight);
  }else{
    for(var hIdx=0;hIdx<hdr.center.length;hIdx++){
      var hLine=hdr.center[hIdx];
      var hEl=document.createElement('div');
      hEl.className='sw-page-head-line is-'+hLine.kind+' score-meta-'+(hLine.kind==='en'?'titleEn':hLine.kind);
      hEl.textContent=hLine.text;
      hEl.style.top=hLine.y+'px';
      headEl.appendChild(hEl);
    }
    var keyEl=document.createElement('div');
    keyEl.className='sw-page-head-left sw-page-head-key';
    keyEl.textContent=keyText;
    keyEl.style.left=scoreLeft2000.toFixed(1)+'px';
    keyEl.style.top=hdr.metadataY+'px';
    headEl.appendChild(keyEl);
    if(metaSong.bpm){
      var bpmEl=document.createElement('div');
      bpmEl.className='sw-page-head-left sw-page-head-bpm';
      bpmEl.textContent='♩ = '+metaSong.bpm;
      bpmEl.style.left=scoreLeft2000.toFixed(1)+'px';
      bpmEl.style.top=(hdr.metadataY+hdr.sideGap)+'px';
      headEl.appendChild(bpmEl);
    }
    if(hdr.authors.length){
      var rWrap=document.createElement('div');
      rWrap.className='sw-page-head-right score-meta-credits';
      rWrap.style.right=scoreRight2000.toFixed(1)+'px';
      rWrap.style.top=(hdr.metadataY-12).toFixed(1)+'px';
      rWrap.style.transform='none';
      rWrap.style.display='flex';
      rWrap.style.flexDirection='column';
      rWrap.style.gap=Math.max(0,hdr.sideGap-24)+'px';
      rWrap.style.textAlign='right';
      hdr.authors.forEach(function(line){
        var rEl=document.createElement('div');
        rEl.textContent=line;
        rEl.style.lineHeight='1';
        rWrap.appendChild(rEl);
      });
      headEl.appendChild(rWrap);
    }
  }
  var footEl=pageEl.querySelector('.sw-page-foot');
  if(footEl){
    footEl.style.transform='scale('+pScale+')';
    var pn=footEl.querySelector('.sw-page-foot-pagenum');
    if(hdr.pageLabel){
      if(!pn){
        pn=document.createElement('div');
        pn.className='sw-page-foot-pagenum';
        footEl.appendChild(pn);
      }
      pn.textContent=hdr.pageLabel;
      pn.style.right=sidePad2000+'px';
    }else if(pn){
      pn.remove();
    }
  }
}
function mtReassemblePreview(pagesHost,primaryInner){
  if(!pagesHost||!primaryInner)return;
  var allInners=Array.prototype.slice.call(pagesHost.querySelectorAll('.prev-inner'));
  if(allInners.indexOf(primaryInner)<0)allInners.unshift(primaryInner);
  var allLines=[];
  allInners.forEach(function(cur){
    cur.querySelectorAll('.sw-lline').forEach(function(le){
      var si=parseInt(le.getAttribute('data-sec-idx'),10)||0;
      var li=parseInt(le.getAttribute('data-line-idx'),10)||0;
      allLines.push({le:le,si:si,li:li});
    });
  });
  allLines.sort(function(a,b){return (a.si-b.si)||(a.li-b.li);});
  Array.prototype.slice.call(pagesHost.querySelectorAll('.sw-page-extra')).forEach(function(p){p.remove();});
  primaryInner.innerHTML='';
  var curSi=-1,curSec=null;
  allLines.forEach(function(item){
    if(item.si!==curSi){
      curSi=item.si;
      curSec=document.createElement('div');
      curSec.className='sw-lsec prev-sec';
      curSec.setAttribute('data-preview-section',String(curSi));
      var sn=document.createElement('div');
      sn.className='sw-lsec-name prev-sec-name';
      var meta=mtSectionMetaCache[curSi];
      sn.textContent=meta?meta.name:'';
      if(meta&&meta.hidden)sn.style.display='none';
      curSec.appendChild(sn);
      primaryInner.appendChild(curSec);
    }
    curSec.appendChild(item.le);
  });
}
/* Row replacement and its final geometry must finish before the browser paints. */
function fitPreviewNow(){
  if(mtFitFrame)cancelAnimationFrame(mtFitFrame);
  mtFitFrame=0;
  var wrap=document.getElementById('previewWrap');
  if(!wrap)return;
  var pagesHost=wrap.querySelector('.sw-pages-host')||wrap;
  var inner=wrap.querySelector('.sw-page:not(.sw-page-extra) .prev-inner')||wrap.querySelector('.prev-inner');
  if(!inner)return;
  var pageEl=inner.parentElement;
  if(!pageEl||!pageEl.classList||!pageEl.classList.contains('sw-page'))pageEl=null;
  ensureScorePageCss();
  if(pagesHost.querySelector('.sw-page-extra'))mtReassemblePreview(pagesHost,inner);
  resetScoreFit(inner,pageEl);
  normalizePreviewRowHeights(inner);
  if(STRICT_MODE)layoutStrictChordsAll(inner,{skipTight:justifyRowsOn});
  var natWidths=[];
  inner.querySelectorAll('.sw-lrow').forEach(function(row){
    var pd=row.style.display,pw=row.style.width;
    row.style.display='inline-flex';row.style.width='max-content';
    natWidths.push(Math.max(row.scrollWidth,row.offsetWidth));
    row.style.display=pd;row.style.width=pw;
  });
  var chMinW=choralMeasureNaturalMaxWidth(inner);
  if(justifyRowsOn)justifyScoreRows(inner.querySelectorAll('.prev-row'),chMinW?{targetWidth:chMinW}:undefined);
  var natural=measureNaturalScore(inner);
  if(!natural)return;
  natural.height=relayoutRowExtras(inner)||natural.height;

  var pageW=Math.max(1,wrap.clientWidth||natural.width);
  if(!wrap.clientWidth)return;
  var pageH=pageW*MT_A4_RATIO;
  var pScale=pageW/2000;
  var metaSong=mtCollectHeaderSong();
  var hdr=computeA4HeaderMetrics(metaSong,metaSong.title,false,null,{pageIndex:0,totalPages:1});
  var headerH2000=hdr.headerHeight;
  var footerH2000=hdr.footerHeight;
  var availH2000=Math.max(1,2000*MT_A4_RATIO-headerH2000-footerH2000);
  var rowCount=inner.querySelectorAll('.sw-lrow').length;
  var looseInnerW=Math.max(1,natural.width-24);
  var sidePad2000=64;
  var availW2000=2000-sidePad2000*2;
  var targetContentW=availW2000*pScale;
  var ch=Math.max(1,availH2000*pScale);
  var unspreadFill=(natural.height*(availW2000/looseInnerW))/availH2000;
  var hasChoral=!!inner.querySelector('.sw-choral-row');
  var rowStretchMax=hasChoral?3.0:MT_STRETCH_MAX;
  var MIN_READABLE_SCALE_2000=hasChoral?1.45:1.95;

  var lineEls=Array.prototype.slice.call(inner.querySelectorAll('.sw-lline'));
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

  function renderMultiPreview(){
    if(!pageEl)return false;
    resetScoreFit(inner,pageEl);
    if(!hasExplicitBreak)inner.classList.add('sw-a4-tight');
    normalizePreviewRowHeights(inner);
    if(STRICT_MODE)layoutStrictChordsAll(inner,{skipTight:justifyRowsOn});
    var baseChW=choralMeasureNaturalMaxWidth(inner);
    if(justifyRowsOn)justifyScoreRows(inner.querySelectorAll('.sw-lrow'),baseChW?{targetWidth:baseChW}:undefined);
    var baseNat=measureNaturalScore(inner);
    if(!baseNat)return false;
    baseNat.height=relayoutRowExtras(inner)||baseNat.height;
    var baseInnerW=Math.max(1,baseNat.width-24);
    var rawBaseScale2000=availW2000/baseInnerW;
    var baseScale2000=hasChoral?Math.min(rawBaseScale2000,1.75):rawBaseScale2000;
    var hdrCont=computeA4HeaderMetrics(metaSong,metaSong.title,false,null,{pageIndex:1,totalPages:2});
    var contAvailH2000=Math.max(1,2000*MT_A4_RATIO-hdrCont.headerHeight-hdrCont.footerHeight);
    var page1AvailNat=availH2000/baseScale2000;
    var contAvailNat=contAvailH2000/baseScale2000;
    var expCapRatio=hasExplicitBreak?Math.max(1,baseScale2000/MIN_READABLE_SCALE_2000):1;
    var allLinesNow=Array.prototype.slice.call(inner.querySelectorAll('.sw-lline'));
    var prevSec=-1,prevBot=inner.getBoundingClientRect().top;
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
    var pageGroups=mtPartitionLines(lineItems,{
      page1AvailH:page1AvailNat*expCapRatio,
      contAvailH:contAvailNat*expCapRatio,
      auto:!hasExplicitBreak
    });
    if(pageGroups.length<=1)return false;

    var totalPages=pageGroups.length;
    var builtPages=[pageEl],builtInners=[inner];
    for(var p=1;p<totalPages;p++){
      var eInner=document.createElement('div');
      eInner.className='sw-lb prev-inner';
      eInner.dataset.pageIndex=String(p);
      var ePg=mtCreatePageShell(eInner,true);
      pagesHost.appendChild(ePg);
      builtPages.push(ePg);
      builtInners.push(eInner);
    }
    var seenSecOnRender={};
    builtInners.forEach(function(cur){cur.innerHTML='';});
    pageGroups.forEach(function(idxs,pIdx){
      var targetInner=builtInners[pIdx];
      var curSi=-1,curSec=null;
      idxs.forEach(function(iIdx){
        var it=lineItems[iIdx];
        if(it.si!==curSi){
          curSi=it.si;
          curSec=document.createElement('div');
          curSec.className='sw-lsec prev-sec';
          curSec.setAttribute('data-preview-section',String(curSi));
          var firstTime=!seenSecOnRender[it.si];
          seenSecOnRender[it.si]=true;
          if(firstTime){
            var sn=document.createElement('div');
            sn.className='sw-lsec-name prev-sec-name';
            var sm=mtSectionMetaCache[it.si];
            sn.textContent=sm?sm.name:'';
            if(sm&&sm.hidden)sn.style.display='none';
            curSec.appendChild(sn);
          }
          targetInner.appendChild(curSec);
        }
        curSec.appendChild(it.el);
      });
    });

    function runMultiLayout(tight){
      var maxNatW=0,perLineNat=[];
      builtInners.forEach(function(cur,pIdx){
        resetScoreFit(cur,builtPages[pIdx]);
        if(tight)cur.classList.add('sw-a4-tight');
        normalizePreviewRowHeights(cur);
        if(STRICT_MODE)layoutStrictChordsAll(cur,{skipTight:justifyRowsOn});
        cur.querySelectorAll('.sw-lrow').forEach(function(row){
          var pd=row.style.display,pw=row.style.width;
          row.style.display='inline-flex';row.style.width='max-content';
          var rw=Math.max(row.scrollWidth,row.offsetWidth);
          if(rw>maxNatW)maxNatW=rw;
          perLineNat.push({row:row,nw:rw});
          row.style.display=pd;row.style.width=pw;
        });
      });
      if(!maxNatW)return null;
      var sharedNatW=maxNatW+24;
      var allChMinW=choralMeasureNaturalMaxWidth(pagesHost);
      if(allChMinW>maxNatW){maxNatW=allChMinW;sharedNatW=maxNatW+24;}
      if(justifyRowsOn){
        builtInners.forEach(function(cur){
          justifyScoreRows(cur.querySelectorAll('.sw-lrow'),{targetWidth:maxNatW,ratio:MT_STRETCH_RATIO});
        });
      }
      builtInners.forEach(function(cur){
        cur.style.width=sharedNatW+'px';
        if(STRICT_MODE)cur.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
        else cur.querySelectorAll('.sec-label-holder').forEach(function(h){if(h.cecpPlaceSecLabel)h.cecpPlaceSecLabel();});
      });
      layoutStrictArcsAll(pagesHost);
      builtInners.forEach(function(cur){
        positionVoltaRails(cur);
        choralLayoutExtras(cur,hasChoral?{targetWidth:maxNatW}:undefined);
        resolveStrictLabelCollisions(cur);
        layoutFreeSectionLabels(cur);
      });
      perLineNat.forEach(function(entry){
        var row=entry.row,nw=entry.nw;
        var pd=row.style.display,pw=row.style.width;
        row.style.display='inline-flex';row.style.width='max-content';
        var fw=Math.max(row.scrollWidth,row.offsetWidth)||nw||1;
        row.style.display=pd;row.style.width=pw;
        row.dataset.mtInvStretch=String(nw>0&&fw>0?(nw/fw):1);
      });
      var heights=builtInners.map(function(cur){return cur.scrollHeight||1;});
      return {sharedNatW:sharedNatW,heights:heights};
    }

    var mp=runMultiLayout(false);
    if(!mp)return false;
    var pageHdrs=builtPages.map(function(_,idx){return computeA4HeaderMetrics(metaSong,metaSong.title,false,null,{pageIndex:idx,totalPages:totalPages});});
    var pageAvails=pageHdrs.map(function(h){return Math.max(1,2000*MT_A4_RATIO-h.headerHeight-h.footerHeight);});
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
    sharedScale=Math.min(sharedScale,MT_SHORT_MAX_SCALE*pScale);
    if(!isFinite(sharedScale)||sharedScale<=0)sharedScale=1;

    builtPages.forEach(function(pg,idx){
      var curInner=builtInners[idx];
      var pHdr=pageHdrs[idx];
      var pAvail2000=pageAvails[idx];
      var curNatH=mp.heights[idx];
      var curRowCount=curInner.querySelectorAll('.sw-lrow').length;
      var unspreadH2000=curNatH*(sharedScale/pScale);
      var isShortPage=unspreadH2000/pAvail2000<0.74;
      var offY=pHdr.headerHeight*pScale;
      if(isShortPage){
        var slack2000=Math.max(0,pAvail2000-unspreadH2000);
        var topGap2000=Math.min(54,slack2000*0.06);
        var botGap2000=Math.max(120,Math.min(240,slack2000*0.22));
        var maxExtra=Math.max(0,curRowCount-1)*185;
        var tgtH2000=unspreadH2000+Math.min(Math.max(0,slack2000-topGap2000-botGap2000),maxExtra);
        fillScoreHeight(curInner,curNatH,tgtH2000*pScale/sharedScale);
        offY=(pHdr.headerHeight+topGap2000)*pScale;
      }else{
        var tgtH2000=Math.max(0,pAvail2000-24);
        if(unspreadH2000<tgtH2000)fillScoreHeight(curInner,curNatH,tgtH2000*pScale/sharedScale);
      }
      layoutFreeSectionLabels(curInner);
      pg.style.width=pageW.toFixed(1)+'px';
      pg.style.height=pageH.toFixed(1)+'px';
      pg.dataset.scoreMode=isShortPage?'short':'full';
      var offX=(pageW-mp.sharedNatW*sharedScale)/2;
      curInner.style.transformOrigin='left top';
      curInner.style.transform='translate('+offX.toFixed(1)+'px,'+offY.toFixed(1)+'px) scale('+sharedScale+')';
      curInner.style.width=mp.sharedNatW+'px';
      mtApplyHeaderFoot(pg,curInner,pHdr,metaSong,pScale,sidePad2000);
    });
    return true;
  }

  if(forceMultiPage){
    if(renderMultiPreview())return;
    mtReassemblePreview(pagesHost,inner);
    resetScoreFit(inner,pageEl);
    normalizePreviewRowHeights(inner);
    if(STRICT_MODE)layoutStrictChordsAll(inner,{skipTight:justifyRowsOn});
    natWidths=[];
    inner.querySelectorAll('.sw-lrow').forEach(function(row){
      var pd=row.style.display,pw=row.style.width;
      row.style.display='inline-flex';row.style.width='max-content';
      natWidths.push(Math.max(row.scrollWidth,row.offsetWidth));
      row.style.display=pd;row.style.width=pw;
    });
    var reChW=choralMeasureNaturalMaxWidth(inner);
    if(justifyRowsOn)justifyScoreRows(inner.querySelectorAll('.prev-row'),reChW?{targetWidth:reChW}:undefined);
    natural=measureNaturalScore(inner);
    if(!natural)return;
    natural.height=relayoutRowExtras(inner)||natural.height;
  }

  var isShort=rowCount>0&&unspreadFill<0.74;
  if(isShort){
    if(targetContentW/looseInnerW>MT_SHORT_MAX_SCALE*pScale){
      var labelMarksShort=secLabelsSnapshot(inner);
      var shortTargetW=Math.min((2000-sidePad2000*2)/MT_SHORT_MAX_SCALE,looseInnerW*1.35);
      if(justifyRowsOn&&shortTargetW>looseInnerW+1){
        justifyScoreRowsClear(inner);
        if(STRICT_MODE)layoutStrictChordsAll(inner,{skipTight:justifyRowsOn});
        var chMinWShort=Math.max(shortTargetW,choralMeasureNaturalMaxWidth(inner));
        justifyScoreRows(inner.querySelectorAll('.sw-lrow'),{targetWidth:chMinWShort,ratio:MT_STRETCH_RATIO});
        if(hasChoral)choralLayoutExtras(inner,{targetWidth:chMinWShort});
        var shortNat=measureNaturalScore(inner);
        if(shortNat)natural=shortNat;
        natural.height=relayoutRowExtras(inner,hasChoral?chMinWShort:0)||natural.height;
      }
      secLabelsRestore(labelMarksShort);
      natural.height=inner.scrollHeight||natural.height;
    }else{
      resolveStrictLabelCollisions(inner);
      natural.height=inner.scrollHeight||natural.height;
    }
  }else if(looseInnerW*ch<natural.height*targetContentW){
    var labelMarks=secLabelsSnapshot(inner);
    inner.classList.add('sw-a4-tight');
    normalizePreviewRowHeights(inner);
    choralResetLayout(inner);
    var tightNat=measureNaturalScore(inner);
    if(tightNat)natural=tightNat;
    natural.height=relayoutRowExtras(inner)||natural.height;
    var tightInnerW=Math.max(1,natural.width-24);
    var targetW=Math.min((natural.height*targetContentW)/ch,tightInnerW*rowStretchMax);
    if(justifyRowsOn&&targetW>tightInnerW+1){
      justifyScoreRowsClear(inner);
      if(STRICT_MODE)layoutStrictChordsAll(inner,{skipTight:justifyRowsOn});
      var chTightW=Math.max(targetW,choralMeasureNaturalMaxWidth(inner));
      justifyScoreRows(inner.querySelectorAll('.sw-lrow'),{targetWidth:chTightW,ratio:MT_STRETCH_RATIO});
      if(hasChoral)choralLayoutExtras(inner,{targetWidth:chTightW});
      var wideNat=measureNaturalScore(inner);
      if(wideNat)natural=wideNat;
      natural.height=relayoutRowExtras(inner,hasChoral?chTightW:0)||natural.height;
    }
    secLabelsRestore(labelMarks);
    natural.height=inner.scrollHeight||natural.height;
    var curInnerW=Math.max(1,natural.width-24);
    var postTargetW=Math.min((natural.height*targetContentW)/ch,tightInnerW*rowStretchMax);
    if(justifyRowsOn&&postTargetW>curInnerW+2){
      inner.querySelectorAll('[data-sl-pad]').forEach(function(el){
        el.style.paddingTop='';
        el.style.paddingBottom='';
        el.removeAttribute('data-sl-pad');
      });
      justifyScoreRowsClear(inner);
      if(STRICT_MODE)layoutStrictChordsAll(inner,{skipTight:justifyRowsOn});
      var chPostW=Math.max(postTargetW,choralMeasureNaturalMaxWidth(inner));
      justifyScoreRows(inner.querySelectorAll('.sw-lrow'),{targetWidth:chPostW,ratio:MT_STRETCH_RATIO});
      if(hasChoral)choralLayoutExtras(inner,{targetWidth:chPostW});
      var postNat=measureNaturalScore(inner);
      if(postNat)natural=postNat;
      natural.height=relayoutRowExtras(inner,hasChoral?chPostW:0)||natural.height;
      secLabelsRestore(labelMarks);
      natural.height=inner.scrollHeight||natural.height;
    }
  }else{
    resolveStrictLabelCollisions(inner);
    natural.height=inner.scrollHeight||natural.height;
  }

  inner.querySelectorAll('.sw-lrow').forEach(function(row,idx){
    var nw=natWidths[idx]||0;
    var pd=row.style.display,pw=row.style.width;
    row.style.display='inline-flex';row.style.width='max-content';
    var fw=Math.max(row.scrollWidth,row.offsetWidth)||nw||1;
    row.style.display=pd;row.style.width=pw;
    row.dataset.mtInvStretch=String(nw>0&&fw>0?(nw/fw):1);
  });

  var innerW=Math.max(1,natural.width-24);
  var scale=Math.min(targetContentW/innerW,ch/natural.height,isShort?MT_SHORT_MAX_SCALE*pScale:Infinity);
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
    natural.height=fillScoreHeight(inner,natural.height,targetH2000*pScale/scale);
    offY=(headerH2000+topGap2000)*pScale;
  }else{
    var targetH2000Full=Math.max(0,availH2000-24);
    if(natural.height*(scale/pScale)<targetH2000Full){
      natural.height=fillScoreHeight(inner,natural.height,targetH2000Full*pScale/scale);
    }
  }
  layoutFreeSectionLabels(inner);

  if(pageEl){
    pageEl.style.width=pageW.toFixed(1)+'px';
    pageEl.style.height=pageH.toFixed(1)+'px';
    pageEl.dataset.scoreMode=isShort?'short':'full';
  }
  var offX=(pageW-natural.width*scale)/2;
  inner.style.transformOrigin='left top';
  inner.style.transform='translate('+offX.toFixed(1)+'px,'+offY.toFixed(1)+'px) scale('+scale+')';
  inner.style.width=natural.width+'px';

  mtApplyHeaderFoot(pageEl,inner,hdr,metaSong,pScale,sidePad2000);
}
/* 网页字体(Space Mono / Noto Serif SC / DM Mono / Noto Sans SC)是异步加载的：
   justify 与量宽若在字体到位前跑，量到的是回退字体的宽度，字体一到行宽就变。 */
if(document.fonts&&document.fonts.ready){
  document.fonts.ready.then(function(){ try{fitPreview();}catch(e){} });
}
if(document.fonts&&typeof document.fonts.addEventListener==='function'){
  document.fonts.addEventListener('loadingdone',function(){ try{fitPreview();}catch(e){} });
}
if(typeof ResizeObserver==='function'){
  var _mtPrevW=0,_mtPrevWrap=document.getElementById('previewWrap');
  if(_mtPrevWrap){
    new ResizeObserver(function(){
      var w=_mtPrevWrap.clientWidth||0;
      if(w&&w!==_mtPrevW){_mtPrevW=w;fitPreview();}
    }).observe(_mtPrevWrap);
  }
}

  /* Keep the ending rail between chords and notes, in unscaled layout coordinates. */
  function positionVoltaRails(scope){scoreLayoutChordRows(scope);
  }
function normalizePreviewRowHeights(scope,rowList){
  var rows=rowList||(scope?Array.prototype.slice.call(scope.querySelectorAll('.prev-row')):[]);
  rows.forEach(function(row){normalizeLyricLanes(row);row.style.setProperty('--row-note-height','0px');});
  var heights=rows.map(function(row){
    var maxH=0;
    row.querySelectorAll('.p-n').forEach(function(noteLane){
      var nh=noteLane.getBoundingClientRect?Math.ceil(noteLane.getBoundingClientRect().height||0):(noteLane.offsetHeight||0);
      maxH=Math.max(maxH,nh);
    });
    return maxH;
  });
  rows.forEach(function(row,i){if(heights[i])row.style.setProperty('--row-note-height',heights[i]+'px');});
}

var STRICT_MODE=true;   // 严格对位模式：**新建默认开**（用户 2026-07-26 要求）/ import 老歌会自动关；建歌时定死，存盘写 align
/* 严格对位模式 UI：建歌时定死——一旦有音符即锁定，不能再切（改模式=新建/重做，符合§8不做切换开关）。 */
function strictHasNotes(){
  return data.some(function(sec){return (sec.lines||[]).some(function(l){
    if(choralIsMultiPartLine(l)){
      return l.parts.some(function(p){return getLineSegs({parts:[p]},0).some(function(s){return s.n&&s.n.trim();})||(p.n&&String(p.n).trim());});
    }
    return (l.segs||[]).some(function(s){return s.n&&s.n.trim();});
  });});
}
function updateStrictUi(){
  var cb=document.getElementById('strictToggle');if(!cb)return;
  cb.checked=!!STRICT_MODE;
  cb.disabled=strictHasNotes();
  var fb=document.getElementById('strictFillBtn');if(fb)fb.style.display=STRICT_MODE?'inline-flex':'none';
}
function onStrictToggle(cb){
  if(strictHasNotes()){cb.checked=STRICT_MODE;return;}  // 已有音符：锁定不可切
  STRICT_MODE=cb.checked;
  renderEditor();
}
/* 自动补齐 @：按 n 的音位数，把 chord/歌词尾部不足的位补 @（已够/超出不动，超出由校验提示）。 */
function strictFillField(val,slotCount){
  var toks=String(val==null?'':val).trim();
  toks=toks?toks.split(/\\s+/):[];
  while(toks.length<slotCount)toks.push('@');
  return toks.join(' ');
}
function strictAutoFill(){
  data.forEach(function(sec){(sec.lines||[]).forEach(function(line){
    if(choralIsMultiPartLine(line)){
      line.parts.forEach(function(part){
        (part.segs||[]).forEach(function(seg){
          var n=String(seg.n||'').trim();if(!n)return;
          var sc=saSplitSlots(n).length;if(!sc)return;
          if(String(seg.chord||'').trim())seg.chord=strictFillField(seg.chord,sc);
          songLyricKeys(seg).forEach(function(key){if(String(seg[key]||'').trim())seg[key]=strictFillField(seg[key],sc);});
        });
      });
      return;
    }
    (line.segs||[]).forEach(function(seg){
      var n=String(seg.n||'').trim();if(!n)return;
      var sc=saSplitSlots(n).length;if(!sc)return;
      seg.chord=strictFillField(seg.chord,sc);
      songLyricKeys(seg).forEach(function(key){if(key==='lyric'||String(seg[key]||'').trim())seg[key]=strictFillField(seg[key],sc);});
    });
  });});
}
function strictAutoFillClick(){ if(!STRICT_MODE)return; strictAutoFill(); renderEditor(); renderPreview(); }
/* 严格对位一个 seg 渲染成每音位一列（复用 parseJpToken/makeBarline，不另建渲染器）。
   预览与 youth/musiclib 成品逐像素一致：@ 不显示。点任一列 = 定位该 seg 编辑。 */
function buildStrictSegColumnsMT(seg, container, psi, pli, pgi, bold){
  var NB=String.fromCharCode(160);
  var toks=saTokenizeN(seg.n||'');
  var lyricFields=songLyricRows(seg);
  var aligned=saAlignRow(seg.n||'', seg.chord||'', lyricFields);
  var nLy=aligned.lyrics.length, slot=0, pendingSlurOpen=0, pendingSlurClose=0, pendingTupletN=0, lastSlotCol=null;
  function onClick(){previewSegClick(psi,pli,pgi);}
  function lyRow(val,j){var l=document.createElement('div');l.className='p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+(bold?' bold':'');if(val==null){setLyricContentEx(l,NB,mtSetPlainText);return l;}var lsp=saSplitTrailingPunct(String(val));if(lsp.punct){setLyricContentEx(l,lsp.base||NB,mtSetPlainText);var pun=document.createElement('span');pun.className='p-punct';pun.textContent=lsp.punct;l.appendChild(pun);}else{setLyricContentEx(l,String(val),mtSetPlainText);}return l;}
  toks.forEach(function(tok){
    if(tok==='!'){var lc=container.lastElementChild;
      if(lc){lc.setAttribute('data-bb','1');
        /* 编辑器可见提示：断梁本身不占音位、不画任何东西，写的时候看不见容易写错，
           所以在前一个音的右侧挂一条虚线小竖杠。零宽绝对定位，不影响任何布局；
           只有 musictool 有这段，musiclib/youth 的成品谱不会出现。 */
        var _bn=lc.querySelector('.p-n');
        if(_bn&&!_bn.querySelector('.mt-bb-mark')){var _bm=document.createElement('span');_bm.className='mt-bb-mark';_bm.title='断梁 !';_bn.appendChild(_bm);}
      }
      return;}  // 断梁标记
    var _nnav=noteNavOf(tok);if(_nnav){attachNoteNavMark(container.lastElementChild,_nnav);return;}   // *coda/*segno/… 挂在前一个音位的音符上方
    if(saIsDualAtom(tok)){
      var col=document.createElement('div');col.className='prev-seg p-slot';col.setAttribute('data-loc',psi+'-'+pli+'-'+pgi);col.addEventListener('click',onClick);
      if(pendingSlurOpen){col.setAttribute('data-slur-open',pendingSlurOpen);pendingSlurOpen=0;}
      var _isSp=(tok==='sp'||tok==='sp_'||tok==='sp__'||tok==='sp___');if(_isSp)col.setAttribute('data-sp','1');
      if(pendingSlurClose&&!_isSp){col.setAttribute('data-tie-close',((+col.getAttribute('data-tie-close'))||0)+pendingSlurClose);pendingSlurClose=0;}   // ~ 收口跳过 sp(同老版 layoutJpArcs：原子不含 sp)
      if(pendingTupletN){col.setAttribute('data-tuplet-open',pendingTupletN);pendingTupletN=0;}
      var chVal=aligned.chords[slot];
      var c=document.createElement('div');c.className='p-chord'+(chVal?'':' empty');
      if(chVal){
        var stack=saSplitChordStack(chVal);
        if(stack.length<=1){ setChordContentEx(c, chVal, mtSetPlainText); chordChipDecorate(c); }
        else { c.className+=' p-chord-multi'; stack.slice().reverse().forEach(function(sym){ var ln=document.createElement('div');ln.className='p-chord-stk'; setChordContentEx(ln, sym, mtSetPlainText); chordChipDecorate(ln); c.appendChild(ln); }); }
      } else { setChordContentEx(c, NB, mtSetPlainText); }
      chordFitPrepare(c);      // CECP-CHORD-FIT：拆成「前两字(对中) + 尾巴(零宽右延伸)」
      col.appendChild(c);
      var nWrap=document.createElement('div');nWrap.className='p-n';nWrap.appendChild(parseJpToken(tok));col.appendChild(nWrap);
      for(var j=0;j<nLy;j++){col.appendChild(lyRow(aligned.lyrics[j][slot],j));}
      if(col.querySelector('.p-punct'))col.classList.add('p-punct-gap');
      container.appendChild(col);slot++;lastSlotCol=col;
    } else if(isBarlineTok(tok)){
      var b=document.createElement('div');b.className='prev-seg p-slot p-barslot';b.setAttribute('data-loc',psi+'-'+pli+'-'+pgi);b.addEventListener('click',onClick);
      var bc=document.createElement('div');bc.className='p-chord empty';setChordContentEx(bc,NB,mtSetPlainText);b.appendChild(bc);
      var bn=document.createElement('div');bn.className='p-n';bn.appendChild(makeBarline(tok));b.appendChild(bn);
      for(var j2=0;j2<nLy;j2++){b.appendChild(lyRow(NB,j2));}
      container.appendChild(b);
    } else if(extractInlineTimeSignToken(tok)){
      var t2=document.createElement('div');t2.className='prev-seg p-slot p-barslot';t2.setAttribute('data-loc',psi+'-'+pli+'-'+pgi);t2.addEventListener('click',onClick);
      var tc=document.createElement('div');tc.className='p-chord empty';setChordContentEx(tc,NB,mtSetPlainText);t2.appendChild(tc);
      var tn=document.createElement('div');tn.className='p-n';tn.appendChild(makeTimeSignature(extractInlineTimeSignToken(tok)));t2.appendChild(tn);
      for(var j3=0;j3<nLy;j3++){t2.appendChild(lyRow(NB,j3));}
      container.appendChild(t2);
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
  var slots=[].slice.call(row.querySelectorAll('.prev-seg.p-slot'));
  slots.forEach(function(c){[].forEach.call(c.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line'),function(u){u.style.right='';u.style.left='';});});
  ['jp-u1-line','jp-u2-line','jp-u3-line'].forEach(function(cls){
    for(var i=0;i<slots.length-1;i++){
      var a=slots[i],b=slots[i+1];
      if(a.classList.contains('p-barslot')||b.classList.contains('p-barslot'))continue;
      if(a.getAttribute('data-bb'))continue;  // 断梁标记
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
/* 严格对位：连音线弧 + 三连音圆弧。读列上的 data-slur-open/close、data-tuplet-open/close、data-tie-open/close。 */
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
  function box(col){var el=col.querySelector('.jp-num')||col.querySelector('.jp-plain-sym')||col.querySelector('.p-n')||col;var r=el.getBoundingClientRect(),rr=row.getBoundingClientRect();var _od=col.querySelector('.jp-dot-top');var _or=(_od&&_od.getBoundingClientRect().height)?_od.getBoundingClientRect():null;var _t=(_or&&_or.top<r.top)?_or.top:(r.top+Math.min(2.5,r.height*0.12));   // 高音点在数字上方：弧线要抬到点之上,免得压住看不清
      return {cx:(r.left+r.width/2-rr.left)/scale,top:(_t-rr.top)/scale};}
  var lyLim0=-Infinity;if(row.previousElementSibling){var rrT0=row.getBoundingClientRect().top;[].forEach.call(row.previousElementSibling.querySelectorAll('.p-lyric,.ch-ly-cell'),function(el){var lr=el.getBoundingClientRect();if(lr.height>0)lyLim0=Math.max(lyLim0,(lr.bottom-rrT0)/scale);});}
  computeStrictArcLifts(groups,tups);
  var ARCH=6.5,STK=1.4,GAP=0.8,ASTEP=5.5,reserve=0;
  groups.forEach(function(g){reserve=Math.max(reserve,9+g._lift*ASTEP);});
  tups.forEach(function(g){reserve=Math.max(reserve,14+g._lift*ASTEP);});
  [].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),function(ch){if(reserve)ch.style.marginBottom=reserve+'px';});  // 整行和弦统一抬到弧线之上（一行一个高度）
  var host=document.createElement('div');host.className='strict-arc-svg';
  host.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:4;color:currentColor;';
  groups.forEach(function(g){
    var a=box(slots[g.s]),b=box(slots[g.e]),L=a.cx,W=b.cx-a.cx,nt=Math.min(a.top,b.top);
    for(var _k=g.s+1;_k<g.e;_k++){var _mt=box(slots[_k]).top;if(_mt<nt)nt=_mt;}
    if(W<8)W=8;
    var top=nt-GAP-ARCH-g._lift*ASTEP,arcH=ARCH;
    if(isFinite(lyLim0)&&top<lyLim0+2){var _cl=lyLim0+2;arcH=Math.max(4,(top+ARCH)-_cl);top=_cl;}
    var div=document.createElement('div');
    div.style.cssText='position:absolute;box-sizing:border-box;pointer-events:none;left:'+L.toFixed(1)+'px;top:'+top.toFixed(1)+'px;width:'+W.toFixed(1)+'px;height:'+arcH.toFixed(1)+'px;border:'+STK+'px solid currentColor;border-bottom:none;border-radius:50% 50% 0 0/100% 100% 0 0;';
    host.appendChild(div);
  });
  tups.forEach(function(g){
    var a=box(slots[g.s]),b=box(slots[g.e]),L=a.cx,W=b.cx-a.cx,nt=Math.min(a.top,b.top);
    for(var _k=g.s+1;_k<g.e;_k++){var _mt=box(slots[_k]).top;if(_mt<nt)nt=_mt;}
    var top=nt-GAP-ARCH-g._lift*ASTEP,tH=ARCH;
    if(isFinite(lyLim0)&&top<lyLim0+2){var _cl2=lyLim0+2;tH=Math.max(4,(top+ARCH)-_cl2);top=_cl2;}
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
    function box(col){var el=col.querySelector('.jp-num')||col.querySelector('.jp-plain-sym')||col.querySelector('.p-n')||col;var r=el.getBoundingClientRect(),rr=row.getBoundingClientRect();var _od=col.querySelector('.jp-dot-top');var _or=(_od&&_od.getBoundingClientRect().height)?_od.getBoundingClientRect():null;var _t=(_or&&_or.top<r.top)?_or.top:(r.top+Math.min(2.5,r.height*0.12));   // 高音点在数字上方：弧线要抬到点之上,免得压住看不清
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
/* Input events never rebuild the whole song. Structural edits still use renderPreview(). */
var mtPreviewFrame=0,mtPreviewRows={},mtPreviewFull=false,mtCodeTimer=0;
function cancelScheduledPreview(){
  if(mtPreviewFrame)cancelAnimationFrame(mtPreviewFrame);
  mtPreviewFrame=0;mtPreviewRows={};mtPreviewFull=false;
}
function scheduleCode(){
  if(mtCodeTimer)clearTimeout(mtCodeTimer);
  mtCodeTimer=setTimeout(renderCode,180);
}
function schedulePreview(si,li){
  if(typeof si!=='number'||typeof li!=='number')mtPreviewFull=true;
  else{mtPreviewRows[si+'-'+li]=[si,li];refreshPartParityPill(si,li);}
  mtDraftSaveSoon();
  if(!mtPreviewFrame)mtPreviewFrame=requestAnimationFrame(flushPreview);
}
function flushPreview(){
  var rows=mtPreviewRows,full=mtPreviewFull;
  cancelScheduledPreview();
  var pagesHost=document.querySelector('#previewWrap .sw-pages-host');
  var inner=document.querySelector('#previewWrap .sw-page:not(.sw-page-extra) .prev-inner')||document.querySelector('#previewWrap .prev-inner');
  if(full||!inner||!pagesHost){renderPreview();return;}
  var metaTitle=((document.getElementById('meta-title')||{}).value||'').trim();
  mtSectionMetaCache=data.map(function(sec){return {name:sec.name||'',hidden:(sec.name||'').trim()===metaTitle};});
  var changed=[];
  var keys=Object.keys(rows);
  for(var i=0;i<keys.length;i++){
    var si=rows[keys[i]][0],li=rows[keys[i]][1],sec=data[si];
    if(!sec){renderPreview();return;}
    var firstSec=pagesHost.querySelector('[data-preview-section="'+si+'"]');
    if(!firstSec){renderPreview();return;}
    var pn=firstSec.querySelector('.prev-sec-name');
    if(pn){
      pn.textContent=sec.name||'';
      if((sec.name||'').trim()===metaTitle)pn.style.display='none';
      else if(pn.style.display)pn.style.display='';
    }
    if(li<0)continue;
    var old=pagesHost.querySelectorAll('[data-preview-line="'+si+'-'+li+'"]');
    if(!old.length||!sec.lines[li]){renderPreview();return;}
    var wasPb=old[0].getAttribute('data-page-break')==='1';
    var nowPb=!!(sec.lines[li]&&sec.lines[li].pageBreak);
    if(wasPb!==nowPb){renderPreview();return;}
    var fragment=buildPreviewLine(sec.lines[li],si,li);
    Array.prototype.forEach.call(fragment.childNodes,function(node){
      if(!node.classList)return;
      if(node.classList.contains('prev-row')||node.classList.contains('sw-choral-row'))changed.push(node);
      if(node.querySelectorAll){
        node.querySelectorAll('.prev-row').forEach(function(r){changed.push(r);});
        node.querySelectorAll('.sw-choral-row').forEach(function(r){changed.push(r);});
      }
    });
    old[0].parentNode.insertBefore(fragment,old[0]);
    Array.prototype.forEach.call(old,function(node){node.remove();});
  }
  renderFreeLabelsPreview(pagesHost);
  normalizePreviewRowHeights(null,changed.filter(function(n){return n.classList.contains('prev-row');}));
  if(changed.length)fitPreviewNow();
  scheduleCode();
  updateStrictUi();
}
function buildPreviewLine(line,psi,pli){
  var fragment=document.createDocumentFragment();
  var le=document.createElement('div');
  le.className='sw-lline';
  le.setAttribute('data-sec-idx',String(psi));
  le.setAttribute('data-line-idx',String(pli));
  le.setAttribute('data-preview-line',psi+'-'+pli);
  if(line&&line.pageBreak){
    le.setAttribute('data-page-break','1');
  }
  if(typeof choralIsMultiPartLine==='function'&&choralIsMultiPartLine(line)){
    var chRow=choralBuildLineRow(line,{
      show:{chord:true,jianpu:true,lyric:true,pinyin:false},
      bold:!!(line.bold||line.b),st:0,useFlat:false,
      parseJpToken:parseJpToken,makeBarline:makeBarline,makeTimeSignature:makeTimeSignature,
      trChord:function(sym){return sym;},
      setChordContent:function(el,tx){setChordContentEx(el,tx,mtSetPlainText);},
      setLyricContent:function(el,tx){setLyricContentEx(el,tx,mtSetPlainText);},
      chordChipDecorate:chordChipDecorate,chordFitPrepare:chordFitPrepare,
      normLyricText:function(s){return String(s||'');},songLyricRows:songLyricRows,
      alignRow:saAlignRow,tokenizeN:saTokenizeN,isDualAtom:saIsDualAtom,
      splitChordStack:saSplitChordStack,splitTrailingPunct:saSplitTrailingPunct,
      onSlotClick:function(partIdx){if(typeof previewPartClick==='function')previewPartClick(psi,pli,partIdx);}
    });
    chRow.setAttribute('data-sec-idx',String(psi));
    chRow.setAttribute('data-line-idx',String(pli));
    le.appendChild(chRow);
    fragment.appendChild(le);
    return fragment;
  }
      var row=document.createElement('div');row.className='sw-lrow prev-row'+(line.bold?' bold':'');
      row.setAttribute('data-sec-idx',String(psi));
      row.setAttribute('data-line-idx',String(pli));
      var voltaWrap=null,voltaWaitEnd=false;
      line.segs.forEach(function(seg,pgi){
        if(!segIsRenderableBlock(seg))return;
        if(segIsLabelBlock(seg)){
          var lb=segRenderLabelBlock(seg,row);
          var lbTag=lb.firstChild;
          if(lbTag){
            lbTag.title='按住左右拖动调整位置 · 点击定位编辑行';
            lbTag.addEventListener('pointerdown',function(ev){startLabelDrag(ev,psi,pli,pgi,lbTag);});
          }
          if(STRICT_MODE){   // 严格模式：段落标记独立一行(不与弧线/和弦挤)
            var lwRow=document.createElement('div');lwRow.className='strict-label-row';
            if(lbTag){lbTag.style.position='relative';lbTag.style.top=((Number(seg.dy)||0))+'px';lbTag.style.fontSize='13px';lwRow.appendChild(lbTag);}
            else lwRow.appendChild(lb);
            le.appendChild(lwRow);
            return;
          }
          (voltaWrap||row).appendChild(lb);
          return;
        }
        if(STRICT_MODE){
          var _vs=getVoltaStartLabel(seg.n);
          if(_vs){
            if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
            row.classList.add('has-volta');voltaWrap=document.createElement('span');voltaWrap.className='prev-volta';voltaWrap.setAttribute('data-v',_vs+'.');
            voltaWaitEnd=voltaHasMatchingEnd(line.segs,pgi);
          }
          buildStrictSegColumnsMT(seg,(voltaWrap||row),psi,pli,pgi,line.bold);
          if(voltaWrap&&hasVoltaEnd(seg.n)){voltaWrap.classList.add('closed');row.appendChild(voltaWrap);voltaWrap=null;voltaWaitEnd=false;}
          else if(voltaWrap&&!voltaWaitEnd){row.appendChild(voltaWrap);voltaWrap=null;}
          return;
        }
        var s=document.createElement('div');s.className='prev-seg';
        s.setAttribute('data-loc',psi+'-'+pli+'-'+pgi);
        s.addEventListener('click',function(){previewSegClick(psi,pli,pgi);});
        var c=document.createElement('div');c.className='p-chord'+(seg.chord?'':' empty');setChordContentEx(c,seg.chord||String.fromCharCode(160),mtSetPlainText);chordChipDecorate(c);s.appendChild(c);
        s.appendChild(renderNStr(seg.n||'',{inlineTimeSign:getSegInlineTimeSign(seg)}));
        songLyricKeys(seg).forEach(function(key,j){
          var l=document.createElement('div');l.className='p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+(line.bold?' bold':'');
          setLyricContentEx(l,seg[key]||String.fromCharCode(160),mtSetPlainText);s.appendChild(l);
        });
        // 检测 volta 开始（indexOf 避免反斜杠在 CMS 里丢失）
        var _vn=getVoltaStartLabel(seg.n);
        if(_vn){
          if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
          row.classList.add('has-volta');
          voltaWrap=document.createElement('span');
          voltaWrap.className='prev-volta';
          voltaWrap.setAttribute('data-v',_vn+'.');
          voltaWaitEnd=voltaHasMatchingEnd(line.segs,pgi);
        }
        (voltaWrap||row).appendChild(s);
        // 检测 volta 结束
        if(voltaWrap&&hasVoltaEnd(seg.n)){
          voltaWrap.classList.add('closed');
          row.appendChild(voltaWrap);
          voltaWrap=null;
          voltaWaitEnd=false;
        }else if(voltaWrap&&!voltaWaitEnd){
          row.appendChild(voltaWrap);
          voltaWrap=null;
        }
      });
      if(voltaWrap)row.appendChild(voltaWrap); // 未闭合的 volta
  if(line){
    var firstSlot=row.querySelector('.prev-seg.p-slot,.prev-seg');
    var nLyCount=firstSlot?firstSlot.querySelectorAll('.p-lyric').length:0;
    if(Array.isArray(line.lyricPrefix)&&line.lyricPrefix.length){
      row.insertBefore(choralBuildLyricPrefixCol(line.lyricPrefix,true,nLyCount,!!(line.bold||line.b)),row.firstChild);
    }
    if(Array.isArray(line.lyricSuffix)&&line.lyricSuffix.length){
      row.appendChild(choralBuildLyricSuffixCol(line.lyricSuffix,true,nLyCount,!!(line.bold||line.b)));
    }
    if(line.barNo!=null&&line.barNo!==''){
      choralAttachBarNo(row,line.barNo);
    }
  }
  le.appendChild(row);
  fragment.appendChild(le);
  return fragment;
}
function buildMetadataPreview(){
  function value(id){return (document.getElementById('meta-'+id)||{}).value||'';}
  if(!value('title')&&!value('artist')&&!value('sub')&&!value('lyricist')&&!value('composer'))return null;
  var header=document.createElement('div');header.className='sw-page-head score-meta-preview';header.style.cssText='padding:12px 8px 18px;margin-bottom:12px;line-height:1.5;';
  [['title','700 28px serif'],['titleEn','500 16px sans-serif'],['artist','500 14px sans-serif'],['sub','400 12px sans-serif']].forEach(function(row){
    if(!value(row[0]))return;
    var line=document.createElement('div');line.className='score-meta-'+row[0];line.textContent=value(row[0]);line.style.cssText='text-align:center;margin:3px 0;overflow-wrap:anywhere;font:'+row[1]+';';header.appendChild(line);
  });
  var bottom=document.createElement('div');bottom.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px;font-size:11px;';
  var left=document.createElement('div');left.textContent='1='+value('key')+'  '+value('timesign')+'  ♩='+value('bpm');
  var right=document.createElement('div');right.className='score-meta-credits';right.style.textAlign='right';
  var lyricist=value('lyricist'),composer=value('composer');
  var credits=lyricist&&lyricist===composer?['词曲：'+lyricist]:[lyricist?'作词：'+lyricist:'',composer?'作曲：'+composer:''].filter(Boolean);
  credits.forEach(function(text){var line=document.createElement('div');line.textContent=text;right.appendChild(line);});
  bottom.appendChild(left);bottom.appendChild(right);header.appendChild(bottom);return header;
}
function renderPreview(){
  cancelScheduledPreview();
  if(typeof ensureScorePageCss==='function')ensureScorePageCss();
  var wrap=document.getElementById('previewWrap');wrap.innerHTML='';
  var pagesHost=document.createElement('div');pagesHost.className='sw-pages-host';
  var inner=document.createElement('div');inner.className='sw-lb prev-inner';
  inner.dataset.pageIndex='0';
  var page=mtCreatePageShell(inner,false);
  var metadata=buildMetadataPreview();
  if(metadata){
    var oldHead=page.querySelector('.sw-page-head');
    if(oldHead)page.replaceChild(metadata,oldHead);
    else page.insertBefore(metadata,inner);
  }
  var metaTitle=((document.getElementById('meta-title')||{}).value||'').trim();
  mtSectionMetaCache=data.map(function(sec){return {name:sec.name||'',hidden:(sec.name||'').trim()===metaTitle};});

  data.forEach(function(sec,psi){
    var ps=document.createElement('div');ps.className='sw-lsec prev-sec';ps.setAttribute('data-preview-section',psi);
    var pn=document.createElement('div');pn.className='sw-lsec-name prev-sec-name';pn.textContent=sec.name||'';
    if((sec.name||'').trim()===metaTitle)pn.style.display='none';
    ps.appendChild(pn);
    sec.lines.forEach(function(line,pli){
      ps.appendChild(buildPreviewLine(line,psi,pli));
    });
    inner.appendChild(ps);
  });
  renderFreeLabelsPreview(inner);
  pagesHost.appendChild(page);
  wrap.appendChild(pagesHost);

  // scoreImg 预览放在 A4 纸下方，不进入 .sw-lb（支持多页数组）
  var scoreUrls=mtParseScoreImgList((document.getElementById('meta-scoreimg')&&document.getElementById('meta-scoreimg').value)||'','https://cecpadua.github.io/resouces/scoreIMG/');
  if(scoreUrls.length){
    scoreUrls.forEach(function(scoreUrl,idx){
      var si=document.createElement('div');si.style.cssText='margin-top:12px;';
      if(scoreUrls.length>1){
        var cap=document.createElement('div');
        cap.textContent='第 '+(idx+1)+' / '+scoreUrls.length+' 页';
        cap.style.cssText='font-size:11px;color:var(--ink2);margin-bottom:4px;font-family:sans-serif;';
        si.appendChild(cap);
      }
      var img=document.createElement('img');img.src=scoreUrl;
      img.style.cssText='max-width:100%;border-radius:6px;border:1px solid var(--border);display:block;';
      img.onerror=function(){si.style.display='none';};
      si.appendChild(img);wrap.appendChild(si);
    });
  }

  normalizePreviewRowHeights(inner);
  fitPreviewNow();
  renderCode();
  updateStrictUi();
}
function jq(s){ return JSON.stringify(s); }
function serializeSegObj(seg){
  if(segIsLabelBlock(seg)){
    var lobj={label:seg.label};
    if(seg.style)lobj.style=seg.style;
    if(Number(seg.dx))lobj.dx=Number(seg.dx);
    if(Number(seg.dy))lobj.dy=Number(seg.dy);
    return lobj;
  }
  if(!segIsRenderableBlock(seg))return seg;
  var obj={chord:seg.chord||''};
  var segTimeSign=getSegInlineTimeSign(seg)||String(seg.timeSign||seg.ts||seg.meter||'').trim();
  if(segTimeSign)obj.timeSign=segTimeSign;
  if(seg.n&&seg.n.trim())obj.n=seg.n;
  songLyricKeys(seg).forEach(function(key){if(key==='lyric'||seg[key])obj[key]=seg[key]||'';});
  return obj;
}
function serializePartObj(part){
  var out={part:part.part||''};
  if(part.group==='solo'||part.group==='piano')out.group=part.group;
  if(part.clef)out.clef=part.clef;
  if(typeof part.octaveShift==='number')out.octaveShift=part.octaveShift;
  if(Array.isArray(part.lyricPrefix)&&part.lyricPrefix.length)out.lyricPrefix=part.lyricPrefix.slice();
  if(Array.isArray(part.lyricSuffix)&&part.lyricSuffix.length)out.lyricSuffix=part.lyricSuffix.slice();
  var segs=Array.isArray(part.segs)?part.segs:[flatPartToSeg(part)];
  if(segs.length===1&&!segIsLabelBlock(segs[0])&&segIsRenderableBlock(segs[0])){
    var s=segs[0];
    if(s.chord&&String(s.chord).trim())out.chord=s.chord;
    var ts=getSegInlineTimeSign(s)||String(s.timeSign||s.ts||s.meter||'').trim();
    if(ts)out.timeSign=ts;
    if(s.n&&String(s.n).trim())out.n=s.n;
    songLyricKeys(s).forEach(function(key){if(s[key]&&String(s[key]).trim())out[key]=s[key];});
  }else{
    out.segs=segs.map(serializeSegObj);
  }
  return out;
}
function buildSectionsJson(){
  var lines=['['];
  data.forEach(function(sec,si){
    var last=si===data.length-1;
    lines.push('  {');
    lines.push('    "name": '+jq(sec.name)+',');
    lines.push('    "lines": [');
    sec.lines.forEach(function(line,li){
      var lastLine=li===sec.lines.length-1;
      var hasPre=Array.isArray(line.lyricPrefix)&&line.lyricPrefix.length;
      var hasSuf=Array.isArray(line.lyricSuffix)&&line.lyricSuffix.length;
      var hasBar=line.barNo!=null&&line.barNo!==''&&isFinite(Number(line.barNo));
      if(choralIsMultiPartLine(line)){
        var headProps=[];
        if(line.bold)headProps.push('"b": true');
        if(line.pageBreak)headProps.push('"pageBreak": true');
        if(hasBar)headProps.push('"barNo": '+Number(line.barNo));
        if(hasPre)headProps.push('"lyricPrefix": '+JSON.stringify(line.lyricPrefix));
        if(hasSuf)headProps.push('"lyricSuffix": '+JSON.stringify(line.lyricSuffix));
        lines.push('      { '+(headProps.length?headProps.join(', ')+', ':'')+'"parts": [');
        line.parts.forEach(function(part,pi){
          var lastPart=pi===line.parts.length-1;
          lines.push('        '+JSON.stringify(serializePartObj(part))+(lastPart?'':','));
        });
        lines.push('      ]}'+(lastLine?'':','));
        return;
      }
      var isObj=!!(line.bold||line.pageBreak||hasBar||hasPre||hasSuf);
      if(isObj){
        var objProps=[];
        if(line.bold)objProps.push('"b": true');
        if(line.pageBreak)objProps.push('"pageBreak": true');
        if(hasBar)objProps.push('"barNo": '+Number(line.barNo));
        if(hasPre)objProps.push('"lyricPrefix": '+JSON.stringify(line.lyricPrefix));
        if(hasSuf)objProps.push('"lyricSuffix": '+JSON.stringify(line.lyricSuffix));
        lines.push('      { '+objProps.join(', ')+', "line": [');
      } else {
        lines.push('      [');
      }
      line.segs.forEach(function(seg,gi){
        var lastSeg=gi===line.segs.length-1;
        lines.push('        '+JSON.stringify(serializeSegObj(seg))+(lastSeg?'':','));
      });
      lines.push(isObj?'      ]}'+(!lastLine?',':''):'      ]'+(!lastLine?',':''));
    });
    lines.push('    ]');
    lines.push('  }'+(last?'':','));
  });
  lines.push(']');
  return lines.join('\\n');
}
function buildSectionLabelsJson(){
  var items=normalizeSectionLabels(sectionLabels);
  if(!items.length)return '';
  var lines=['['];
  items.forEach(function(it,idx){
    var obj={label:it.label};
    if(it.style==='jump')obj.style=it.style;
    obj.sec=it.sec;
    obj.line=it.line;
    obj.x=it.x;
    obj.dy=it.dy;
    lines.push('  '+JSON.stringify(obj)+(idx===items.length-1?'':','));
  });
  lines.push(']');
  return lines.join('\\n');
}
function renderCode(){
  if(mtCodeTimer)clearTimeout(mtCodeTimer);mtCodeTimer=0;
  // 输出合法 JSON，可直接存成 .json 文件
  var text='"sections": '+buildSectionsJson();
  var flArr=buildSectionLabelsJson();
  if(flArr)text+=',\\n"sectionLabels": '+flArr;
  document.getElementById('codeBox').textContent=text;
}
function copyCode(){
  renderCode();
  navigator.clipboard.writeText(document.getElementById('codeBox').textContent).then(function(){
    var btns=document.querySelectorAll('.copy-btn');btns[0].textContent='已复制 ✓';
    setTimeout(function(){btns[0].textContent='复制 sections 数组';},2000);
  });
}
function copyFullJson(){
  if(STRICT_MODE){strictAutoFill();renderEditor();}  // 严格对位：存盘前按音位补齐尾部 @
  renderCode();
  var secArr=buildSectionsJson();
  var flArr=buildSectionLabelsJson();

  var bpm=parseInt(document.getElementById('meta-bpm').value)||72;
  var now=new Date();
  var pad=function(n){return n<10?'0'+n:n;};
  var ts=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate())+' '+pad(now.getHours())+':'+pad(now.getMinutes())+':'+pad(now.getSeconds());
  var song={
    version:'1',
    created:'YuEn',
    createdTime:ts,
    id:document.getElementById('meta-id').value||'song-id',
    title:document.getElementById('meta-title').value||'',
    titleEn:document.getElementById('meta-titleEn').value||'',
    artist:document.getElementById('meta-artist').value||'',
    sub:document.getElementById('meta-sub').value||'',
    lyricist:document.getElementById('meta-lyricist').value||'',
    composer:document.getElementById('meta-composer').value||'',
    origKey:document.getElementById('meta-key').value||'C',
    timeSign:normalizeTimeSignValue((document.getElementById('meta-timesign')||{}).value)||'4/4',
    bpm:bpm,
    mp3:(document.getElementById('meta-mp3')||{}).value||'',
    cover:resolveMediaUrl(document.getElementById('meta-cover').value||'','https://cecpadua.github.io/resouces/covers/'),
    lrc:resolveMediaUrl(document.getElementById('meta-lrc').value||'','https://cecpadua.github.io/resouces/lyrics/'),
    youtube:document.getElementById('meta-youtube').value||'',
    scoreImg:mtParseScoreImgValue(document.getElementById('meta-scoreimg').value||'','https://cecpadua.github.io/resouces/scoreIMG/')
  };
  if(STRICT_MODE) song.align='strict';  // 严格对位：写入 align，让 youth/musiclib 走 strict 分支

  // Build JSON string manually to embed sections as raw JSON (already valid)
  var lines=[];
  lines.push('{');
  Object.keys(song).forEach(function(k){
    var v=song[k];
    if(typeof v==='number') lines.push('  "'+k+'": '+v+',');
    else lines.push('  "'+k+'": '+JSON.stringify(v)+',');
  });
  if(flArr){
    lines.push('  "sections": '+secArr+',');
    lines.push('  "sectionLabels": '+flArr);
  }else{
    lines.push('  "sections": '+secArr);
  }
  lines.push('}');
  var fullJson=lines.join('\\n');

  // Validate before copying
  try{
    JSON.parse(fullJson);
  }catch(e){
    alert('JSON 格式有误: '+e.message);
    return;
  }

  navigator.clipboard.writeText(fullJson).then(function(){
    var btns=document.querySelectorAll('.copy-btn');
    btns[1].textContent='已复制 ✓';
    setTimeout(function(){btns[1].textContent='复制完整 JSON 文件';},2000);
  });
}
function switchTop(name,btn){
  /* 只清面板 tab 的 on；data-action 类按钮（如「⇔ 对齐」）自管开关态 */
  document.querySelectorAll('.top-tab[data-top-tab]').forEach(function(t){t.classList.remove('on');});
  document.querySelectorAll('.top-panel').forEach(function(p){p.classList.remove('on');});
  var targetBtn=btn||document.querySelector('.top-tab[data-top-tab="'+name+'"]');
  if(targetBtn)targetBtn.classList.add('on');
  var panel=document.getElementById('top-'+name);
  if(panel)panel.classList.add('on');
  if(name==='preview'){
    if(mtPreviewFrame)flushPreview();
    else fitPreviewNow();
  }
  if(name==='code')renderCode();
  if(name==='tools')runToolCheck();
}
function bindTopbarActions(){
  var bar=document.querySelector('.topbar-tabs');
  if(!bar||bar.__bound)return;
  bar.__bound=true;
  bar.addEventListener('click',function(e){
    var btn=e.target.closest('button');
    if(!btn)return;
    var tab=btn.getAttribute('data-top-tab');
    var action=btn.getAttribute('data-action');
    if(tab){switchTop(tab,btn);return;}
    if(action==='import')openImport();
    else if(action==='bulk-lyric')openBulkLyric();
    else if(action==='check')openCheck();
    else if(action==='justify')toggleJustifyRows(btn);
  });
}
function toggleJustifyRows(btn){
  justifyRowsOn=!justifyRowsOn;
  btn=btn||document.querySelector('.top-tab[data-action="justify"]');
  if(btn)btn.classList.toggle('on',justifyRowsOn);
  fitPreview();
}
function bindToolActions(){
  var panel=document.getElementById('top-tools');
  if(!panel||panel.__bound)return;
  panel.__bound=true;
  panel.addEventListener('click',function(e){
    var btn=e.target.closest('button[data-tool-action]');
    if(!btn)return;
    var action=btn.getAttribute('data-tool-action');
    if(action==='check')runToolCheck();
    else if(action==='format')formatScoreData();
    else if(action==='play-line')playCurrentLine();
    else if(action==='play-song')playWholeSong();
    else if(action==='stop')stopToolPlayback();
    else if(action==='transpose')previewTranspose();
  });
}

/* ════════════════════════════════════════
   键盘
════════════════════════════════════════ */
document.addEventListener('keydown',function(e){
  var el=document.activeElement;
  // ⌘F / Ctrl+F → 聚焦编辑器搜索框（含焦点在输入框内时）
  if((e.metaKey||e.ctrlKey)&&(e.key==='f'||e.key==='F')){
    var sInp=document.getElementById('segSearchInput');
    if(sInp){e.preventDefault();sInp.focus();sInp.select();return;}
  }
  if(el.tagName==='INPUT'||el.tagName==='TEXTAREA')return;
  var isMeta=e.metaKey||e.ctrlKey;
  var k=e.key;
  if(isMeta){
    if(k==='z'||k==='Z'){e.preventDefault();undoAction();return;}
    if(k==='c'||k==='C'){e.preventDefault();copyToks();return;}
    if(k==='x'||k==='X'){e.preventDefault();cutToks();return;}
    if(k==='v'||k==='V'){e.preventDefault();pasteToks();return;}
    return;
  }
  // Alt/Option 快捷键：格子级别操作
  // 用 e.code 而不是 e.key，因为 Mac Option+字母 会产生特殊字符
  if(e.altKey){
    var code=e.code||'';
    if(code==='KeyC'){e.preventDefault();copySeg();return;}
    if(code==='KeyV'){e.preventDefault();pasteSeg();return;}
    if(code==='KeyR'){e.preventDefault();pasteSegReplace();return;}
    if(code==='KeyX'){e.preventDefault();cutSeg();return;}
    return;
  }
  if(k==='/' || k==='／'){
    e.preventDefault();
    if(typeof setRibbonTab==='function')setRibbonTab('dual',true);
    var dualTop=document.getElementById('dual-top');
    if(dualTop){dualTop.focus();dualTop.select();}
    else appendCustomToken();
    return;
  }
  if(curSi<0)return;
  if(k==='#'||k==='k'||k==='K'){e.preventDefault();setAccidental('#');return;}
  if(k==='j'||k==='J'){e.preventDefault();setAccidental('b');return;}
  if(k==='='||k==='h'||k==='H'){e.preventDefault();setAccidental('=');return;}
  if(/^[0-7]$/.test(k)){e.preventDefault();inputNote(parseInt(k));return;}
  if(k===' '){e.preventDefault();appendTok(buildSpacerTok());return;}
  if(k==='\\\\' || k==='-'){e.preventDefault();inputSpecial('-');return;}
  if(k==='Backspace'){e.preventDefault();deleteSelected();return;}
  if(k==='Escape'){e.preventDefault();clearSel();clearSegSel();renderEditor();reactivate();updateStatus();return;}
  if(k==='ArrowLeft'){e.preventDefault();moveCursor('left');return;}
  if(k==='ArrowRight'){e.preventDefault();moveCursor('right');return;}
  if(k==='ArrowUp'){e.preventDefault();var os=['low2','low1','mid','high1','high2'];var i=os.indexOf(oct);if(i<os.length-1)setOct(os[i+1]);return;}
  if(k==='ArrowDown'){e.preventDefault();var os=['low2','low1','mid','high1','high2'];var i=os.indexOf(oct);if(i>0)setOct(os[i-1]);return;}
  if(k===','){e.preventDefault();toggleDot();return;}
  if(k==='[' || k==='s' || k==='S'){e.preventDefault();toggleSlur();return;}
  if(k==='d'||k==='D'){e.preventDefault();toggleXSlur();return;}
  if(k==='x' || k==='X'){e.preventDefault();closeXSlur();return;}
  if(k==='f' || k==='F'){e.preventDefault();toggleFermata();return;}
  if(k==='g' || k==='G'){e.preventDefault();toggleGrace();return;}
  if(k==='b' || k==='B'){e.preventDefault();appendTok('|');return;}
  if(k==='m' || k==='M'){e.preventDefault();appendTok('||');return;}
  if(k==='!'){e.preventDefault();appendTok('!');return;}  // 断梁
  if(k==='n'){e.preventDefault();appendTok('~');return;}
  if(k==='N'){e.preventDefault();appendSpanTie();return;}
  if(k==='i'||k==='I'){e.preventDefault();setInputMode('insert');return;}
  if(k==='o'||k==='O'){e.preventDefault();setInputMode('overwrite');return;}
  if(k==='q'||k==='Q'){e.preventDefault();setDur('whole');return;}
  if(k==='w'||k==='W'){e.preventDefault();setDur('half');return;}
  if(k==='e'||k==='E'){e.preventDefault();setDur('quarter');return;}
  if(k==='r'||k==='R'){e.preventDefault();setDur('eighth');return;}
  if(k==='t'||k==='T'){e.preventDefault();setDur('16th');return;}
  if(k==='y'||k==='Y'){e.preventDefault();setDur('32nd');return;}
});

/* ════════════════════════════════════════
   导入
════════════════════════════════════════ */
function openImport(){
  document.getElementById('importOverlay').classList.add('open');
  document.getElementById('importTA').value='';
  document.getElementById('importErr').textContent='';
  setTimeout(function(){document.getElementById('importTA').focus();},50);
}
function closeImport(){document.getElementById('importOverlay').classList.remove('open');}
function doImport(){
  var raw=document.getElementById('importTA').value.trim();
  var err=document.getElementById('importErr');err.textContent='';
  try{
    STRICT_MODE = /"align"\\s*:\\s*"strict"/.test(raw);  // 导入 align:"strict" → 严格对位模式（缺字段=老规则）
    var arrStr=raw;
    // 找第一个 [ 到最后一个 ]，支持所有格式：
    // sections: [...],  /  var SECTIONS = [...];  / 直接粘贴数组
    var firstBracket=raw.indexOf('[');
    if(firstBracket>=0){
      var lastBracket=raw.lastIndexOf(']');
      if(lastBracket>firstBracket)arrStr=raw.slice(firstBracket,lastBracket+1);
    }
    var importedSong=null,importedFrag=null;
    try{var fullSong=JSON.parse(raw);if(fullSong&&Array.isArray(fullSong.sections))importedSong=fullSong;}catch(ignore){}
    if(!importedSong){try{var frag=JSON.parse('{'+raw+'}');if(frag&&Array.isArray(frag.sections))importedFrag=frag;}catch(ignore2){}}
    var parsed=importedSong?importedSong.sections:(importedFrag?importedFrag.sections:eval('('+arrStr+')'));
    if(!Array.isArray(parsed))throw new Error('不是数组');
    saveUndo();
    var keepSeg=function(seg){return !!seg&&typeof seg==='object';};
    data=parsed.map(function(sec){
      return{name:sec.name||'',lines:(sec.lines||[]).map(function(line){
        if(Array.isArray(line))return{bold:false,segs:line.filter(keepSeg)};
        var out;
        if(Array.isArray(line.parts)&&line.parts.length){
          out={bold:!!line.b,parts:line.parts.filter(keepSeg).map(function(p){
            var ng=(p.group==='solo'||p.group==='piano')?p.group:'choir';
            var mp={part:p.part||'',group:ng,segs:Array.isArray(p.segs)?p.segs.filter(keepSeg):[flatPartToSeg(p)]};
            if(p.clef)mp.clef=p.clef;
            if(typeof p.octaveShift==='number')mp.octaveShift=p.octaveShift;
            if(Array.isArray(p.lyricPrefix)&&p.lyricPrefix.length)mp.lyricPrefix=p.lyricPrefix.slice();
            if(Array.isArray(p.lyricSuffix)&&p.lyricSuffix.length)mp.lyricSuffix=p.lyricSuffix.slice();
            return mp;
          })};
        }else{
          out={bold:!!line.b,segs:(line.line||[]).filter(keepSeg)};
        }
        if(line.barNo!=null&&line.barNo!=='')out.barNo=Number(line.barNo);
        if(line.pageBreak===true||line.pageBreak===1||line.pageBreak==='true')out.pageBreak=true;
        if(Array.isArray(line.lyricPrefix)&&line.lyricPrefix.length)out.lyricPrefix=line.lyricPrefix.slice();
        if(Array.isArray(line.lyricSuffix)&&line.lyricSuffix.length)out.lyricSuffix=line.lyricSuffix.slice();
        return out;
      })};
    });
    var rawFreeLabels=(importedSong&&importedSong.sectionLabels)||(importedFrag&&importedFrag.sectionLabels)||[];
    sectionLabels=normalizeSectionLabels(rawFreeLabels);
    freeLabelsOpen=sectionLabels.length>0;
    if(importedSong){
      var importedMeta={},aliases={key:'origKey',timesign:'timeSign',scoreimg:'scoreImg'},defaults={key:'C',timesign:'4/4',bpm:72};
      MT_META_IDS.forEach(function(k){var value=importedSong[aliases[k]||k];importedMeta[k]=value==null?(defaults[k]||''):value;});
      mtApplyMeta(importedMeta);
    }
    curSi=-1;curLi=-1;curPt=-1;curGi=-1;curTok=-1;clearSel();
    closeImport();renderEditor();updateStrictUi();
  }catch(e){err.textContent='解析失败：'+e.message;}
}
document.getElementById('importOverlay').addEventListener('click',function(e){if(e.target===this)closeImport();});


/* ════════════════════════════════════════
   批量填歌词
════════════════════════════════════════ */
function _getLyricSlots(scopeSi){
  // 返回所有有音符的 seg 引用（n 非空）
  // scopeSi >= 0 时只处理该段落
  var slots=[];
  var secs=(scopeSi>=0)?[{sec:data[scopeSi],si:scopeSi}]:data.map(function(s,i){return{sec:s,si:i};});
  secs.forEach(function(item){
    item.sec.lines.forEach(function(line,li){
      if(choralIsMultiPartLine(line)){
        line.parts.forEach(function(p,pi){
          (p.segs||[]).forEach(function(seg,gi){
            if(seg.n&&seg.n.trim())slots.push({seg:seg,si:item.si,li:li,pt:pi,gi:gi});
          });
        });
      }else{
        (line.segs||[]).forEach(function(seg,gi){
          if(seg.n&&seg.n.trim())slots.push({seg:seg,si:item.si,li:li,pt:-1,gi:gi});
        });
      }
    });
  });
  return slots;
}
function _lyfillScope(){
  var el=document.querySelector('input[name="lyfill-scope"]:checked');
  return el?el.value:'all';
}
function openBulkLyric(){
  document.getElementById('lyfillOverlay').classList.add('open');
  document.getElementById('lyfillTA').value='';
  document.getElementById('lyfillStats').textContent='';
  document.getElementById('lyfillStats').className='lyfill-stats';
  setTimeout(function(){document.getElementById('lyfillTA').focus();},50);
}
function closeBulkLyric(){
  document.getElementById('lyfillOverlay').classList.remove('open');
}
function updateLyfillStats(){
  var text=document.getElementById('lyfillTA').value.replace(/\\s/g,'');
  var scope=_lyfillScope();
  var scopeSi=(scope==='cur'&&curSi>=0)?curSi:-1;
  var slots=_getLyricSlots(scopeSi);
  var el=document.getElementById('lyfillStats');
  if(!text){el.textContent='';el.className='lyfill-stats';return;}
  var msg='歌词字数: '+text.length+'  /  音符格数: '+slots.length;
  if(text.length===slots.length){el.className='lyfill-stats ok';msg+='  ✓ 完全匹配';}
  else if(text.length>slots.length){el.className='lyfill-stats warn';msg+='  ⚠ 歌词多 '+(text.length-slots.length)+' 字（多余部分忽略）';}
  else{el.className='lyfill-stats warn';msg+='  ⚠ 歌词少 '+(slots.length-text.length)+' 字（剩余格子将清空）';}
  el.textContent=msg;
}
function applyBulkLyric(){
  var text=document.getElementById('lyfillTA').value.replace(/\\s/g,'');
  if(!text){closeBulkLyric();return;}
  var scope=_lyfillScope();
  var scopeSi=(scope==='cur'&&curSi>=0)?curSi:-1;
  var slots=_getLyricSlots(scopeSi);
  saveUndo();
  slots.forEach(function(item,i){
    item.seg.lyric=i<text.length?text[i]:'';
  });
  closeBulkLyric();
  renderEditor();
  if(curSi>=0)reactivate();
}
setTimeout(function(){
  var lyfillOverlay=document.getElementById('lyfillOverlay');
  if(lyfillOverlay)lyfillOverlay.addEventListener('click',function(e){if(e.target===this)closeBulkLyric();});
  var lyfillTA=document.getElementById('lyfillTA');
  if(lyfillTA)lyfillTA.addEventListener('input',updateLyfillStats);
  var radios=document.querySelectorAll('input[name="lyfill-scope"]');
  radios.forEach(function(r){r.addEventListener('change',updateLyfillStats);});
},0);

/* ════════════════════════════════════════
   工具：检查 / 格式化 / 试移调 / 试听
════════════════════════════════════════ */
function eachSeg(fn){
  data.forEach(function(sec,si){
    (sec.lines||[]).forEach(function(line,li){
      if(choralIsMultiPartLine(line)){
        line.parts.forEach(function(p,pi){
          (p.segs||[]).forEach(function(seg,gi){fn(seg,line,sec,si,li,gi,pi,p);});
        });
      }else{
        (line.segs||[]).forEach(function(seg,gi){fn(seg,line,sec,si,li,gi,-1,null);});
      }
    });
  });
}
function escapeRegExpText(s){
  return String(s||'').split('').map(function(ch){
    return '. * + ? ^ $ { } ( ) | [ ] \\\\'.indexOf(ch)>=0?'\\\\'+ch:ch;
  }).join('');
}
function countOpen(str,needle){return (String(str||'').match(new RegExp(escapeRegExpText(needle),'g'))||[]).length;}
function collectToolIssues(){
  var issues=[],totalN=0,totalL=0;
  data.forEach(function(sec,si){
    var noteCount=0,lyricCount=0;
    (sec.lines||[]).forEach(function(line,li){
      var checkList=function(list,partTag){
        (list||[]).forEach(function(seg,gi){
          var loc=(sec.name||('段落 '+(si+1)))+' / 行 '+(li+1)+(partTag?' ['+partTag+']':'')+' / 格 '+(gi+1);
          var n=String(seg.n||'').trim();
          if(n){noteCount++;totalN++;if(seg.lyric&&String(seg.lyric).trim()){lyricCount++;totalL++;}}
          if(n){
            if(countOpen(n,'(')!==countOpen(n,')'))issues.push({kind:'warn',text:loc+'：圆括号可能未配对'});
            if(countOpen(n,'([')!==countOpen(n,'])'))issues.push({kind:'warn',text:loc+'：跨线连音 ([ / ]) 可能未配对'});
            var _nToks=n.split(/\\s+/);
            var _tupOpen=_nToks.filter(function(t){return t==='{3'||t==='{5';}).length;
            var _tupClose=_nToks.filter(function(t){return t==='}';}).length;
            if(_tupOpen!==_tupClose)issues.push({kind:'warn',text:loc+'：连音组 {3/{5 可能未闭合'});
            if(/\\[v/.test(n)&&n.indexOf(']v')<0)issues.push({kind:'warn',text:loc+'：房子线开始后没有在同格结束，可确认后续格是否有 ]v'});
            if(/[｜／]/.test(n))issues.push({kind:'warn',text:loc+'：含全角符号，点“整理格式”可统一'});
            if(n&&/[|]/.test(n)===false&&n.split(/\\s+/).length>=6)issues.push({kind:'warn',text:loc+'：这一格音符较长但没有小节线，建议确认'});
          }
          if(chordLooksSuspicious(seg.chord))issues.push({kind:'bad',text:loc+'：和弦 “'+seg.chord+'” 可能写错'});
          if(STRICT_MODE&&n){  // 严格对位：按音位校验和弦/各行歌词 token 数
            var _lf=songLyricRows(seg);
            saAlignRow(n,seg.chord||'',_lf).warnings.forEach(function(w){issues.push({kind:'warn',text:loc+'：'+w.field+' 有 '+w.got+' 个 token 对 '+w.need+' 个音位，第 '+w.slot+' 个音位起对不上'});});
          }
        });
      };
      if(choralIsMultiPartLine(line)){
        var parity=computeLineParity(line);
        var lineLoc=(sec.name||('段落 '+(si+1)))+' / 行 '+(li+1);
        if(parity&&parity.countMismatch)issues.push({kind:'warn',text:lineLoc+'：各声部小节数不一致'});
        else if(parity&&!parity.ok)issues.push({kind:'warn',text:lineLoc+'：跨声部第 '+parity.mismatches.map(function(m){return m.measureNo;}).join('、')+' 小节拍数不齐'});
        line.parts.forEach(function(p,pi){checkList(p.segs,p.part||('声部'+(pi+1)));});
      }else{
        checkList(line.segs,'');
      }
    });
    if(!STRICT_MODE&&noteCount!==lyricCount)issues.push({kind:'warn',text:(sec.name||('段落 '+(si+1)))+'：歌词 '+lyricCount+' / 音符格 '+noteCount});
  });
  if(STRICT_MODE)issues.unshift({kind:issues.some(function(x){return x.kind==='warn'||x.kind==='bad';})?'warn':'ok',text:'严格对位：和弦/歌词按音位校验（'+totalN+' 个音符格）'});
  else issues.unshift({kind:(totalN===totalL?'ok':'warn'),text:'合计：歌词 '+totalL+' / 音符格 '+totalN+(totalN===totalL?'，匹配':'，有未填歌词')});
  if(issues.length===1&&issues[0].kind==='ok')issues.push({kind:'ok',text:'结构检查没有发现明显问题'});
  return issues;
}
function renderToolIssues(targetId){
  var out=document.getElementById(targetId||'toolCheckOut');
  if(!out)return;
  var issues=collectToolIssues();
  out.innerHTML=issues.map(function(it){return '<div class="tool-issue '+it.kind+'">'+esc(it.text)+'</div>';}).join('');
}
function runToolCheck(){renderToolIssues('toolCheckOut');}
function normalizeNText(n){
  return String(n||'').replace(/｜/g,'|').replace(/／/g,'/').replace(/\s+/g,' ').trim();
}
function formatScoreData(){
  saveUndo();
  eachSeg(function(seg){
    seg.chord=String(seg.chord||'').replace(/\s+/g,' ').trim();
    seg.n=normalizeNText(seg.n);
    songLyricKeys(seg).forEach(function(k){if(seg[k]!=null)seg[k]=String(seg[k]).trim();});
  });
  renderEditor();
  runToolCheck();
}
function previewTranspose(){
  var from=parseKeyName((document.getElementById('tool-from-key')||{}).value||'C');
  var to=parseKeyName((document.getElementById('tool-to-key')||{}).value||'C');
  var a=NOTE_MAP[from.root],b=NOTE_MAP[to.root];
  var out=document.getElementById('toolTransposeOut');
  if(a===undefined||b===undefined){out.textContent='调名无法识别';return;}
  var st=(b-a+12)%12,useFlat=!!FLAT_KEYS[to.root],lines=[];
  eachSeg(function(seg,line,sec,si,li,gi){
    if(seg.chord&&String(seg.chord).trim()){
      lines.push((sec.name||('段落 '+(si+1)))+' L'+(li+1)+'-'+(gi+1)+': '+seg.chord+'  =>  '+trChordEx(seg.chord,st,useFlat,trChordText));
    }
  });
  out.textContent=lines.length?lines.join('\\n'):'当前没有和弦可预览';
}
var toolAudioCtx=null,toolPlayTimers=[];
function stopToolPlayback(){
  toolPlayTimers.forEach(function(t){clearTimeout(t);});
  toolPlayTimers=[];
}
function getToolAudioCtx(){
  var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  if(!toolAudioCtx)toolAudioCtx=new AC();
  if(toolAudioCtx.resume)toolAudioCtx.resume();
  return toolAudioCtx;
}
function tokenToMidi(tok,key){
  tok=String(tok||'').trim();
  if(tok.charAt(0)==='{'){var ge=tok.indexOf('}');if(ge>1)tok=tok.slice(ge+1);}
  if(!tok||tok==='sp'||tok.indexOf('|')>=0||tok==='-'||tok==='('||tok===')'||tok==='{'||tok==='}')return null;
  var m=tok.match(/^([#b=]?)([0-7])([,']*)(?:[·_^]*)/);
  if(!m||m[2]==='0')return null;
  var degree=parseInt(m[2],10),scale=[0,0,2,4,5,7,9,11];
  var base=NOTE_MAP[parseKeyName(key||'C').root];if(base===undefined)base=0;
  var semi=scale[degree]+base+60;
  if(m[1]==='#')semi++; else if(m[1]==='b')semi--;
  for(var i=0;i<m[3].length;i++){semi+=m[3][i]==="'"?12:-12;}
  return semi;
}
function tokDuration(tok,bpm){
  var beat=60/(bpm||72),s=String(tok||'');
  if(s.charAt(0)==='{'){var ge=s.indexOf('}');if(ge>1)s=s.slice(ge+1);}
  var d=s.indexOf('___')>=0?beat/8:(s.indexOf('__')>=0?beat/4:(s.indexOf('_')>=0?beat/2:beat));
  if(s.indexOf('·')>=0)d*=1.5;
  if(s==='-')d=beat;
  return Math.max(.08,d);
}
function playMidi(midi,when,dur){
  var ac=getToolAudioCtx();if(!ac||midi==null)return;
  var osc=ac.createOscillator(),gain=ac.createGain();
  osc.type='sine';
  osc.frequency.value=440*Math.pow(2,(midi-69)/12);
  gain.gain.setValueAtTime(0.0001,when);
  gain.gain.exponentialRampToValueAtTime(0.12,when+0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001,when+Math.max(0.05,dur*.86));
  osc.connect(gain);gain.connect(ac.destination);
  osc.start(when);osc.stop(when+dur);
}
function collectPlayTokens(scopeLine){
  var items=[];
  eachSeg(function(seg,line,sec,si,li,gi){
    if(scopeLine&&!(si===curSi&&li===curLi))return;
    String(seg.n||'').split(/\s+/).forEach(function(tok){if(tok)items.push(tok);});
  });
  return items;
}
function playTokens(tokens){
  stopToolPlayback();
  var ac=getToolAudioCtx();if(!ac)return;
  var bpm=parseInt((document.getElementById('meta-bpm')||{}).value,10)||72;
  var key=(document.getElementById('meta-key')||{}).value||'C';
  var t=ac.currentTime+0.06;
  tokens.forEach(function(tok){
    if(tok.charAt(0)==='~')return; // 连音线不占时值
    var dur=tokDuration(tok,bpm),midi=tokenToMidi(tok,key);
    if(midi!=null)playMidi(midi,t,Math.min(dur,1.2));
    t+=dur;
  });
}
function playCurrentLine(){
  if(curSi<0){runToolCheck();return;}
  playTokens(collectPlayTokens(true));
}
function playWholeSong(){playTokens(collectPlayTokens(false));}

/* ════════════════════════════════════════
   检查状态（音符 / 歌词 对照）
════════════════════════════════════════ */
function openCheck(){
  var content=document.getElementById('checkContent');
  content.innerHTML='';
  collectToolIssues().forEach(function(it){
    var row=document.createElement('div');
    row.className='check-row';
    var nm=document.createElement('span');nm.className='check-sec-name';nm.textContent=it.text;row.appendChild(nm);
    var nums=document.createElement('span');nums.className='check-nums '+(it.kind==='ok'?'check-ok':(it.kind==='bad'?'check-warn':'check-warn'));
    nums.textContent=it.kind==='ok'?'✓':'⚠';
    row.appendChild(nums);content.appendChild(row);
  });
  document.getElementById('checkOverlay').classList.add('open');
}
function closeCheck(){
  document.getElementById('checkOverlay').classList.remove('open');
}
setTimeout(function(){
  var checkOverlay=document.getElementById('checkOverlay');
  if(checkOverlay)checkOverlay.addEventListener('click',function(e){if(e.target===this)closeCheck();});
},0);


/* ════════════════════════════════════════
   输入状态栏更新
════════════════════════════════════════ */
var _durLabel={whole:'全音符',half:'2分',quarter:'4分',eighth:'8分','16th':'16分','32nd':'32分'};
var _octLabel={low2:'低2',low1:'低1',mid:'中',high1:'高1',high2:'高2'};
function updateInputState(){
  // 总音符：统计全部 data 中有 n 的 seg
  var total=0;
  eachSeg(function(seg){if(seg.n&&seg.n.trim())total++;});
  var _si=document.getElementById('is-total');if(_si)_si.textContent=total;
  var _so=document.getElementById('is-oct');if(_so)_so.textContent=_octLabel[oct]||oct;
  var _sd=document.getElementById('is-dur');if(_sd)_sd.textContent=_durLabel[dur]||dur;
  var _ss=document.getElementById('is-sec');if(_ss)_ss.textContent=(curSi>=0&&data[curSi])?data[curSi].name:'无';
  // 房子线：当前格子的 n 里是否含有 volta token
  var voltaStr='无';
  var curN=getActiveSeg()||{};
  if(curSi>=0&&curLi>=0&&curGi>=0){
    var vl=getVoltaStartLabel(curN.n);
    if(vl)voltaStr=vl+'房';
    else if(hasVoltaEnd(curN.n))voltaStr='房尾';
  }
  var voltaEl=document.getElementById('is-volta');
  if(voltaEl)voltaEl.textContent=voltaStr;
  syncToggleUI();
  var voltaPill=voltaEl&&voltaEl.parentElement;
  if(voltaPill){
    voltaPill.classList.toggle('featured',voltaStr!=='无');
    voltaPill.classList.toggle('accent',voltaStr==='无');
  }
  var clip=document.getElementById('is-clip');
  if(clip)clip.textContent=(segClipboard&&segClipboard.length)?segClipboard.length+' 格':(tokClipboard.length?tokClipboard.length+' 项':'空');
  syncAccidentalUI();
}

// scoreImg 变更时刷新预览
(function(){
  var el=document.getElementById('meta-scoreimg');
  if(el)el.addEventListener('input',function(){schedulePreview();});
})();

// Expose handlers for inline onclick/oninput hooks rendered in HTML strings.
Object.assign(window, {
  openImport: openImport,
  closeImport: closeImport,
  doImport: doImport,
  openBulkLyric: openBulkLyric,
  closeBulkLyric: closeBulkLyric,
  applyBulkLyric: applyBulkLyric,
  openCheck: openCheck,
  closeCheck: closeCheck,
  switchTop: switchTop,
  copyCode: copyCode,
  copyFullJson: copyFullJson,
  addSection: addSection,
  addLine: addLine,
  delSection: delSection,
  moveLine: moveLine,
  moveSection: moveSection,
  moveSegVert: moveSegVert,
  segSearchNext: segSearchNext,
  segSearchPrev: segSearchPrev,
  delLine: delLine,
  updateLineBarNo: updateLineBarNo,
  convertToMultiPart: convertToMultiPart,
  convertToSingleVoice: convertToSingleVoice,
  addPartTrack: addPartTrack,
  movePartTrack: movePartTrack,
  delPartTrack: delPartTrack,
  previewPartClick: previewPartClick,
  setOct: setOct,
  setDur: setDur,
  setInputMode: setInputMode,
  setAccidental: setAccidental,
  inputNote: inputNote,
  inputSpecial: inputSpecial,
  appendTok: appendTok,
  setTieSpan: setTieSpan,
  appendSpanTie: appendSpanTie,
  appendNavTok: appendNavTok,
  appendInlineTimeSignToken: appendInlineTimeSignToken,
  appendCustomVolta: appendCustomVolta,
  appendCustomToken: appendCustomToken,
  setDualDur: setDualDur,
  toggleDualDot: toggleDualDot,
  toggleDualFermata: toggleDualFermata,
  dualPick: dualPick,
  clearDualRow: clearDualRow,
  insertDualToken: insertDualToken,
  clearDualBuilder: clearDualBuilder,
  toggleDot: toggleDot,
  toggleFermata: toggleFermata,
  toggleGrace: toggleGrace,
  toggleSlur: toggleSlur,
  toggleXSlur: toggleXSlur,
  closeXSlur: closeXSlur,
  toggleTuplet: toggleTuplet,
  deleteSelected: deleteSelected,
  undoAction: undoAction,
  clearN: clearN,
  copySeg: copySeg,
  pasteSeg: pasteSeg,
  pasteSegReplace: pasteSegReplace,
  runToolCheck: runToolCheck,
  formatScoreData: formatScoreData,
  previewTranspose: previewTranspose,
  playCurrentLine: playCurrentLine,
  playWholeSong: playWholeSong,
  stopToolPlayback: stopToolPlayback
});

/* ══════════════════════════════════════════
   草稿自动缓存 —— 防误触「返回上一页」丢失编辑
   存 localStorage(同源,教程 key 已在用)；回来自动恢复 + 顶部提示 + 轻拦截返回。
   本块在 srcdoc 模板内：不用反引号、不用正则。
════════════════════════════════════════════ */
var MT_DRAFT_KEY='mt_draft_v1';
var MT_META_IDS=['id','title','titleEn','artist','sub','lyricist','composer','key','timesign','bpm','mp3','cover','lrc','youtube','scoreimg'];
function mtCollectMeta(){
  var m={};
  MT_META_IDS.forEach(function(k){var el=document.getElementById('meta-'+k);if(el)m[k]=el.value;});
  return m;
}
function mtApplyMeta(m){
  if(!m)return;
  MT_META_IDS.forEach(function(k){var el=document.getElementById('meta-'+k);if(el&&m[k]!=null)el.value=(k==='scoreimg')?mtFormatScoreImg(m[k]):m[k];});
}
function mtDraftMeaningful(p){
  if(!p||!p.data)return false;
  if(p.meta&&(p.meta.title||p.meta.artist||(p.meta.id&&p.meta.id!=='song-id')))return true;
  if(Array.isArray(p.sectionLabels)&&p.sectionLabels.length>0)return true;
  var found=false;
  var chkSeg=function(sg){
    if(!sg)return;
    if((sg.n&&String(sg.n).trim())||songLyricRows(sg).some(function(value){return value.trim();})||(sg.chord&&String(sg.chord).trim())||sg.label)found=true;
  };
  (p.data||[]).forEach(function(sec){(sec.lines||[]).forEach(function(ln){
    if(Array.isArray(ln.parts)&&ln.parts.length){
      ln.parts.forEach(function(pt){(pt.segs||[pt]).forEach(chkSeg);});
    }else{
      (ln.segs||[]).forEach(chkSeg);
    }
  });});
  return found;
}
function mtDraftSave(){
  try{
    var payload={v:1,t:Date.now(),strict:!!STRICT_MODE,meta:mtCollectMeta(),data:data,sectionLabels:sectionLabels};
    if(!mtDraftMeaningful(payload)){localStorage.removeItem(MT_DRAFT_KEY);return;}
    localStorage.setItem(MT_DRAFT_KEY,JSON.stringify(payload));
  }catch(e){}
}
var mtDraftTimer=null;
function mtDraftSaveSoon(){
  if(mtDraftTimer)clearTimeout(mtDraftTimer);
  mtDraftTimer=setTimeout(mtDraftSave,600);
}
function mtDraftLoad(){
  try{var raw=localStorage.getItem(MT_DRAFT_KEY);return raw?JSON.parse(raw):null;}catch(e){return null;}
}
function mtDraftClear(){try{localStorage.removeItem(MT_DRAFT_KEY);}catch(e){}}
function mtDraftBanner(text,onClear){
  var old=document.getElementById('mt-draft-banner');if(old)old.remove();
  var bar=document.createElement('div');
  bar.id='mt-draft-banner';
  bar.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:10px;z-index:99999;display:flex;align-items:center;gap:10px;background:rgba(20,22,28,0.94);color:#eaf2ff;border:1px solid rgba(120,180,255,0.35);border-radius:12px;padding:8px 14px;font-size:13px;box-shadow:0 6px 24px rgba(0,0,0,0.35);max-width:92vw;';
  var span=document.createElement('span');span.textContent=text;bar.appendChild(span);
  if(onClear){
    var clr=document.createElement('button');
    clr.textContent='清空重来';
    clr.style.cssText='cursor:pointer;background:rgba(255,90,90,0.18);color:#ff9c9c;border:1px solid rgba(255,90,90,0.4);border-radius:8px;padding:4px 10px;font-size:12px;';
    clr.onclick=function(){onClear();bar.remove();};
    bar.appendChild(clr);
  }
  var x=document.createElement('button');
  x.textContent='×';
  x.style.cssText='cursor:pointer;background:transparent;color:#9fb3d0;border:none;font-size:18px;line-height:1;padding:0 4px;';
  x.onclick=function(){bar.remove();};
  bar.appendChild(x);
  document.body.appendChild(bar);
  setTimeout(function(){var b=document.getElementById('mt-draft-banner');if(b===bar)bar.remove();},9000);
}
function mtResetFresh(){
  saveUndo();
  data=[{name:'主歌',lines:[{bold:false,segs:[{chord:'',n:'',lyric:''}]}]}];
  sectionLabels=[];
  freeLabelsOpen=false;
  curSi=-1;curLi=-1;curPt=-1;curGi=-1;curTok=-1;clearSel();
  STRICT_MODE=true;   // 新建一律回到严格模式（默认开）
  MT_META_IDS.forEach(function(k){if(k==='key'||k==='timesign'||k==='bpm')return;var el=document.getElementById('meta-'+k);if(el)el.value='';});
  mtDraftClear();
  renderEditor();if(typeof updateStrictUi==='function')updateStrictUi();
}
function mtDraftRestoreOnBoot(){
  var p=mtDraftLoad();
  if(!mtDraftMeaningful(p))return;
  try{data=p.data;sectionLabels=normalizeSectionLabels(p.sectionLabels);freeLabelsOpen=sectionLabels.length>0;STRICT_MODE=!!p.strict;mtApplyMeta(p.meta);curSi=-1;curLi=-1;curPt=-1;curGi=-1;curTok=-1;clearSel();}catch(e){}
  try{renderEditor();}catch(e){}
  try{renderPreview();}catch(e){}
  try{if(typeof updateStrictUi==='function')updateStrictUi();}catch(e){}
  // banner 延后一拍再加：冷启动时外层打开简谱的代码可能还会动 body/iframe，同步加会被冲掉
  setTimeout(function(){try{mtDraftBanner('已恢复上次未保存的编辑',mtResetFresh);}catch(e){}},180);
}
/* 轻拦截误触返回：常驻一个历史态吸收一次返回；被吸收后下次编辑自动重新武装 */
var mtGuardActive=false;
function mtArmBackGuard(){if(mtGuardActive)return;try{history.pushState({mtGuard:1},'');mtGuardActive=true;}catch(e){}}
window.addEventListener('popstate',function(){
  mtDraftSave();
  if(mtGuardActive){mtGuardActive=false;mtDraftBanner('已存草稿 · 再返回一次即退出编辑',null);}
});
/* 把自动保存 + 重新武装挂到 renderEditor（包裹，不动大函数本体） */
if(typeof renderEditor==='function'){
  var _mtOrigRenderEditor=renderEditor;
  renderEditor=function(){var r=_mtOrigRenderEditor.apply(this,arguments);if(!arguments[2])mtDraftSaveSoon();mtArmBackGuard();return r;};
}
/* meta 输入框改动也触发自动保存 */
MT_META_IDS.forEach(function(k){var el=document.getElementById('meta-'+k);if(el)el.addEventListener('input',function(){mtDraftSaveSoon();schedulePreview();});});
/* 切走/隐藏/卸载那一刻立即存一次兜底 */
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')mtDraftSave();});
window.addEventListener('pagehide',mtDraftSave);

/* 初始化 */
bindTopbarActions();
bindToolActions();
refreshTupletBtns();
initTieSpan();
initSegSearch();
renderEditor();
updateInputState();
initDualBuilder();
mtArmBackGuard();
mtDraftRestoreOnBoot();

/* ── 可拖动分隔条：预览↔编辑区（左右）、段落↔键盘（上下）+ 左右对调，尺寸记忆 ── */
(function initSplitters(){
  var root=document.documentElement;
  var wrap=document.querySelector('.work-wrap');
  if(!wrap)return;
  var splitX=document.getElementById('splitX');
  var splitY=document.getElementById('splitY');
  var bottom=document.querySelector('.bottom-area');
  var LS_X='mt-split-x',LS_Y='mt-split-y',LS_SWAP='mt-swap';
  function clamp(v,a,b){return v<a?a:(v>b?b:v);}
  /* 恢复上次尺寸 / 对调状态 */
  try{
    var vx=localStorage.getItem(LS_X); if(vx)root.style.setProperty('--split-x',vx);
    var vy=localStorage.getItem(LS_Y); if(vy)root.style.setProperty('--split-y',vy);
    if(localStorage.getItem(LS_SWAP)==='1')wrap.classList.add('swap');
  }catch(e){}
  function save(k,v){try{localStorage.setItem(k,v);}catch(e){}}
  function bindDrag(handle,onMove,onEnd){
    if(!handle)return;
    handle.addEventListener('pointerdown',function(e){
      e.preventDefault();
      try{handle.setPointerCapture(e.pointerId);}catch(_){}
      handle.classList.add('on');
      document.body.classList.add('mt-resizing');
      function mv(ev){onMove(ev);}
      function up(){
        try{handle.releasePointerCapture(e.pointerId);}catch(_){}
        handle.classList.remove('on');
        document.body.classList.remove('mt-resizing');
        handle.removeEventListener('pointermove',mv);
        handle.removeEventListener('pointerup',up);
        handle.removeEventListener('pointercancel',up);
        onEnd&&onEnd();
      }
      handle.addEventListener('pointermove',mv);
      handle.addEventListener('pointerup',up);
      handle.addEventListener('pointercancel',up);
    });
  }
  /* 左右：拖动改预览宽度（对调后预览在右，按右缘计算） */
  bindDrag(splitX,function(e){
    var r=wrap.getBoundingClientRect(); if(!r.width)return;
    var pct=wrap.classList.contains('swap')
      ? (r.right-e.clientX)/r.width*100
      : (e.clientX-r.left)/r.width*100;
    root.style.setProperty('--split-x',clamp(pct,22,74).toFixed(2)+'%');
  },function(){save(LS_X,root.style.getPropertyValue('--split-x'));if(typeof fitPreview==='function')fitPreview();});
  /* 上下：拖动改段落编辑高度 */
  bindDrag(splitY,function(e){
    var r=bottom.getBoundingClientRect(); if(!r.height)return;
    var pct=(e.clientY-r.top)/r.height*100;
    root.style.setProperty('--split-y',clamp(pct,20,80).toFixed(2)+'%');
  },function(){save(LS_Y,root.style.getPropertyValue('--split-y'));});
  /* 双击分隔条恢复默认比例 */
  if(splitX)splitX.addEventListener('dblclick',function(){root.style.removeProperty('--split-x');save(LS_X,'');});
  if(splitY)splitY.addEventListener('dblclick',function(){root.style.removeProperty('--split-y');save(LS_Y,'');});
  /* 左右对调 */
  var swapBtn=document.getElementById('btnSwapSides');
  function applySwap(on){
    wrap.classList.toggle('swap',on);
    if(swapBtn)swapBtn.classList.toggle('on',on);
    save(LS_SWAP,on?'1':'0');
    if(typeof fitPreview==='function')fitPreview();
  }
  if(swapBtn){
    swapBtn.classList.toggle('on',wrap.classList.contains('swap'));
    swapBtn.addEventListener('click',function(){applySwap(!wrap.classList.contains('swap'));});
  }
  /* 抓住预览把手拖到另一侧即换边：拖过中线实时吸附，松手落定 */
  var grip=document.getElementById('previewGrip');
  if(grip)grip.addEventListener('pointerdown',function(e){
    e.preventDefault();
    try{grip.setPointerCapture(e.pointerId);}catch(_){}
    document.body.classList.add('mt-moving');
    wrap.classList.add('moving');
    function mv(ev){
      var r=wrap.getBoundingClientRect(); if(!r.width)return;
      wrap.classList.toggle('swap', ev.clientX > r.left+r.width/2);
    }
    function up(){
      try{grip.releasePointerCapture(e.pointerId);}catch(_){}
      document.body.classList.remove('mt-moving');
      wrap.classList.remove('moving');
      grip.removeEventListener('pointermove',mv);
      grip.removeEventListener('pointerup',up);
      grip.removeEventListener('pointercancel',up);
      applySwap(wrap.classList.contains('swap'));
    }
    grip.addEventListener('pointermove',mv);
    grip.addEventListener('pointerup',up);
    grip.addEventListener('pointercancel',up);
  });
})();

function setRibbonTab(name,ensureExpanded){
  var shell=document.getElementById('ribbonShell');
  if(!shell)return;
  if(ensureExpanded&&shell.classList.contains('collapsed')){
    shell.classList.remove('collapsed');
    var cbtn=document.getElementById('ribbonCollapseBtn');
    if(cbtn)cbtn.textContent='收起功能栏 ▴';
    try{localStorage.setItem('mt-ribbon-collapsed','0');}catch(e){}
  }
  shell.querySelectorAll('.rb-tab').forEach(function(b){
    b.classList.toggle('on',b.getAttribute('data-ribbon')===name);
  });
  shell.querySelectorAll('.ribbon-panel').forEach(function(p){
    p.classList.toggle('on',p.id==='rb-panel-'+name);
  });
  try{localStorage.setItem('mt-ribbon-tab',name);}catch(e){}
}
function toggleRibbonCollapse(){
  var shell=document.getElementById('ribbonShell');
  if(!shell)return;
  var col=shell.classList.toggle('collapsed');
  var cbtn=document.getElementById('ribbonCollapseBtn');
  if(cbtn)cbtn.textContent=col?'展开功能栏 ▾':'收起功能栏 ▴';
  try{localStorage.setItem('mt-ribbon-collapsed',col?'1':'0');}catch(e){}
  if(typeof fitPreview==='function')requestAnimationFrame(fitPreview);
}
function toggleRibbonHints(){
  var el=document.getElementById('ribbonHints');
  var btn=document.getElementById('ribbonHintBtn');
  if(!el)return;
  var on=el.classList.toggle('on');
  if(btn)btn.classList.toggle('on',on);
}
(function initRibbonState(){
  try{
    var tab=localStorage.getItem('mt-ribbon-tab');
    if(tab&&(tab==='basic'||tab==='expr'||tab==='dual'))setRibbonTab(tab,false);
    if(localStorage.getItem('mt-ribbon-collapsed')==='1'){
      var shell=document.getElementById('ribbonShell');
      if(shell)shell.classList.add('collapsed');
      var cbtn=document.getElementById('ribbonCollapseBtn');
      if(cbtn)cbtn.textContent='展开功能栏 ▾';
    }
  }catch(e){}
})();
</script>
<!-- ── 批量填歌词 modal ── -->
<div class="lyfill-overlay" id="lyfillOverlay">
  <div class="lyfill-box">
    <div class="lyfill-label">批量填歌词</div>
    <div class="lyfill-hint">粘入歌词文字（连续字符），按顺序自动填入有音符的格子。已有歌词会被覆盖。空格与换行会被忽略。</div>
    <textarea class="lyfill-ta" id="lyfillTA" placeholder="请在这里粘入歌词…"></textarea>
    <div class="lyfill-scope">
      <label><input type="radio" name="lyfill-scope" value="all" checked> 全部段落</label>
      <label><input type="radio" name="lyfill-scope" value="cur"> 仅当前段落</label>
    </div>
    <div class="lyfill-stats" id="lyfillStats"></div>
    <div class="lyfill-btns">
      <button class="lyfill-ok" onclick="applyBulkLyric()">填入</button>
      <button class="lyfill-cancel" onclick="closeBulkLyric()">取消</button>
    </div>
  </div>
</div>

<!-- ── 检查状态 modal ── -->
<div class="check-overlay" id="checkOverlay">
  <div class="check-box">
    <div class="check-title">音符 / 歌词 对照检查</div>
    <div id="checkContent"></div>
    <div style="margin-top:12px;text-align:right;">
      <button class="lyfill-cancel" onclick="closeCheck()">关闭</button>
    </div>
  </div>
</div>

</body>
</html>`;

function openTool(id, name){
  navName.textContent = name;
  hub.style.display = 'none';
  toolview.classList.add('on');
  Object.values(panels).forEach(p => p.classList.remove('on'));
  panels[id].classList.add('on');
  if(id === 'lrc' && !localStorage.getItem(TUT_KEY)) setTimeout(tutOpen, 400);
  if(id === 'jf'  && !localStorage.getItem(TUT_KEY_JF)) setTimeout(tutOpenJF, 400);
  if(id === 'jf'){
    const fr = $('mt-jf-iframe');
    if(!fr.srcdoc && !fr._loaded){
      fr._loaded = true;
      fr.srcdoc = jianpuHTML;
    }
  }
}
function closeTool(){
  toolview.classList.remove('on');
  hub.style.display = '';
  audio.pause();
  updatePlayBtn();
}

$('mt-card-lrc').onclick = () => openTool('lrc','歌词编辑器');
$('mt-card-jf').onclick  = () => openTool('jf','简谱编辑器');
$('mt-back').onclick     = closeTool;
$('mt-help-btn').onclick = () => {
  const isJF = $('mt-panel-jf').classList.contains('on');
  if(isJF){ tutIdxJF=0; tutRenderJF(); $('mt-tut-next').onclick = () => { if(tutIdxJF < tutStepsJF.length-1){ tutIdxJF++; tutRenderJF(); } else tutCloseJF(); }; $('mt-tut-close').onclick=tutCloseJF; $('mt-tut-skip').onclick=tutCloseJF; $('mt-tut-never').onclick=()=>{ localStorage.setItem(TUT_KEY_JF,'1'); tutCloseJF(); }; }
  else { tutIdx=0; tutRender(); $('mt-tut-next').onclick = () => { if(tutIdx < tutSteps.length-1){ tutIdx++; tutRender(); } else tutClose(); }; $('mt-tut-close').onclick=tutClose; $('mt-tut-skip').onclick=tutClose; $('mt-tut-never').onclick=()=>{ localStorage.setItem(TUT_KEY,'1'); tutClose(); }; }
  $('mt-tut').classList.add('open');
};

/* ── LRC 播放器 ── */
const audio = $('mt-audio');
let lrcData = [], autoScroll = true, curIdx = -1;

audio.addEventListener('timeupdate', () => { updateTimeClock(); updateProg(); if(autoScroll) highlightPlaying(); });
audio.addEventListener('play',  updatePlayBtn);
audio.addEventListener('pause', updatePlayBtn);
audio.addEventListener('ended', updatePlayBtn);

function fmt(s){ const m=Math.floor(s/60),sec=s%60; return String(m).padStart(2,'0')+':'+sec.toFixed(2).padStart(5,'0'); }
function fmtLRC(s){ return '['+fmt(s)+']'; }
function updateTimeClock(){ $('mt-time').textContent='['+fmt(audio.currentTime)+']'; }
function updateProg(){ if(audio.duration) $('mt-progfill').style.width=(audio.currentTime/audio.duration*100)+'%'; }
function updatePlayBtn(){ $('mt-playbtn').textContent = audio.paused ? '▶' : '⏸'; }

function highlightPlaying(){
  const t = audio.currentTime;
  let idx = -1;
  lrcData.forEach((l,i) => { if(l.time !== null && l.time <= t) idx = i; });
  if(idx === curIdx) return;
  curIdx = idx;
  document.querySelectorAll('.mt-ly-row').forEach((r,i) => r.classList.toggle('playing', i===idx));
  if(idx >= 0 && autoScroll){
    const rows = document.querySelectorAll('.mt-ly-row');
    if(rows[idx]) rows[idx].scrollIntoView({block:'center',behavior:'smooth'});
  }
}

$('mt-playbtn').onclick = () => { audio.paused ? audio.play() : audio.pause(); };
$('mt-progbar').onclick = e => {
  if(!audio.duration) return;
  const r = e.currentTarget.getBoundingClientRect();
  audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
};
$('mt-vol').oninput = e => { audio.volume = e.target.value; };

/* 上传音乐 */
$('mt-btn-music').onclick = () => $('mt-music-file').click();
$('mt-music-file').onchange = function(){ if(this.files[0]){ audio.src=URL.createObjectURL(this.files[0]); audio.load(); }};

/* 上传歌词 */
$('mt-btn-lyric').onclick = () => $('mt-lyric-file').click();
$('mt-lyric-file').onchange = function(){
  if(!this.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    const parsed = [];
    const timeMap = {}; // 相同时间戳合并为双语（用 | 连接）
    e.target.result.split('\n').forEach(l => {
      const mm = l.match(/^\[(ar|ti|al|by):([^\]]*)\]/i);
      if(mm){ const k=mm[1].toLowerCase(),v=mm[2].trim(); $('mt-meta-'+k) && ($('mt-meta-'+k).value=v); return; }
      const m = l.match(/^\[(\d+):(\d+\.\d+)\](.*)/);
      if(m){
        const t = parseInt(m[1])*60+parseFloat(m[2]);
        const txt = m[3].trim();
        const key = t.toFixed(2);
        if(timeMap[key] !== undefined){
          // 双语LRC：相同时间戳 → 合并用 | 连接
          parsed[timeMap[key]].text += ' | ' + txt;
        } else {
          timeMap[key] = parsed.length;
          parsed.push({time:t, text:txt});
        }
      }
    });
    if(parsed.length){ lrcData=parsed; renderLines(); }
  };
  reader.readAsText(this.files[0]);
};

/* 上传文本 */
$('mt-btn-txt').onclick = () => $('mt-modal-txt').classList.add('open');
$('mt-txt-file').onchange = function(){
  if(!this.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    lrcData = e.target.result.split('\n').map(t => ({time:null, text:t.trim()})).filter(l=>l.text);
    renderLines();
  };
  reader.readAsText(this.files[0]);
};
$('mt-txt-ok').onclick = () => {
  const raw = $('mt-txt-ta').value;
  if(!raw.trim()) return;
  lrcData = raw.split('\n').map(t => ({time:null, text:t.trim()})).filter(l=>l.text);
  $('mt-modal-txt').classList.remove('open');
  $('mt-txt-ta').value = '';
  renderLines();
};
$('mt-txt-cancel').onclick = () => { $('mt-modal-txt').classList.remove('open'); };

/* 查找歌词 */
$('mt-btn-find').onclick = () => window.open('https://music.liuzhijin.cn/', '_blank');

/* 创建歌词 */
$('mt-btn-create').onclick  = () => $('mt-modal-create').classList.add('open');
$('mt-create-cancel').onclick = () => $('mt-modal-create').classList.remove('open');
$('mt-create-ok').onclick = () => {
  const raw = $('mt-create-ta').value.trim();
  if(!raw) return;
  lrcData = raw.split('\n').map(t => ({time:null, text:t}));
  $('mt-modal-create').classList.remove('open');
  renderLines();
};

/* 下载歌词 */
function buildLRCmeta(){
  const ar=$('mt-meta-ar').value, ti=$('mt-meta-ti').value,
        al=$('mt-meta-al').value, by=$('mt-meta-by').value;
  const lines=[];
  if(ar) lines.push('[ar:'+ar+']');
  if(ti) lines.push('[ti:'+ti+']');
  if(al) lines.push('[al:'+al+']');
  if(by) lines.push('[by:'+by+']');
  return {lines, ti};
}
function doDownloadLRC(twin){
  const {lines, ti} = buildLRCmeta();
  if(!twin){
    lrcData.forEach(l => { if(l.time!==null) lines.push(fmtLRC(l.time)+l.text); });
  } else {
    // 双语LRC：同一时间戳出现两次，分别为 | 左边和右边
    const left=[], right=[];
    lrcData.forEach(l => {
      if(l.time===null) return;
      const parts = l.text.split(/(?<!\\)\|/); // 按未转义 | 分割
      left.push({time:l.time, text:(parts[0]||'').trim()});
      right.push({time:l.time, text:(parts[1]||'').trim()});
    });
    left.forEach(l => lines.push(fmtLRC(l.time)+l.text));
    right.forEach(l => lines.push(fmtLRC(l.time)+l.text));
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}));
  a.download=(ti||'lyrics')+'.lrc';
  a.click();
}
$('mt-btn-dl').onclick = () => doDownloadLRC(false);
$('mt-btn-dl-twin').onclick = () => doDownloadLRC(true);

/* Info modal */
$('mt-btn-info').onclick   = () => $('mt-modal-info').classList.add('open');
$('mt-info-ok').onclick    = () => $('mt-modal-info').classList.remove('open');
$('mt-info-cancel').onclick= () => $('mt-modal-info').classList.remove('open');

/* 偏移 */
$('mt-btn-offset').onclick = () => {
  const offset = parseFloat($('mt-offset').value)||0;
  if(!offset) return;
  lrcData.forEach(l => { if(l.time!==null) l.time=Math.max(0,l.time+offset); });
  $('mt-offset').value='0';
  renderLines();
};

/* 同步滚动 toggle */
$('mt-toggle').onclick = () => {
  autoScroll = !autoScroll;
  $('mt-toggle').classList.toggle('on', autoScroll);
  $('mt-toggle-lbl').textContent = autoScroll ? '开' : '关';
};

/* 新增歌词（末尾） */
$('mt-btn-addend').onclick = () => {
  lrcData.push({time:null, text:''});
  renderLines();
  setTimeout(()=>{ const inp=document.querySelectorAll('.mt-ly-inp'); if(inp.length) inp[inp.length-1].focus(); },50);
};

/* ── 渲染歌词列表 ── */
function renderLines(){
  const wrap = $('mt-lines');
  const st   = $('mt-lrc-center').scrollTop;
  wrap.innerHTML = '';
  lrcData.forEach((l, i) => {
    const row = document.createElement('div');
    row.className = 'mt-ly-row' + (i===curIdx?' playing':'');

    // 时间戳（双击编辑）
    const tsWrap = document.createElement('div');
    tsWrap.className = 'mt-ly-ts-wrap';
    const ts = document.createElement('span');
    ts.className = 'mt-ly-time' + (l.time===null?' unstamped':'');
    ts.textContent = l.time!==null ? fmtLRC(l.time) : '[--:--.--]';
    if(l.time!==null) ts.onclick = () => { audio.currentTime=l.time; };
    // 双击进入编辑模式
    ts.ondblclick = (e) => {
      e.stopPropagation();
      const inp = document.createElement('input');
      inp.type='text'; inp.className='mt-ly-time-edit';
      inp.value = l.time!==null ? fmtLRC(l.time) : '[00:00.00]';
      inp.select();
      const commit = () => {
        const m = inp.value.match(/\[?(\d+):(\d+\.\d+)\]?/);
        if(m){ lrcData[i].time = parseInt(m[1])*60+parseFloat(m[2]); }
        renderLines();
      };
      inp.onblur = commit;
      inp.onkeydown = e2 => { if(e2.key==='Enter') inp.blur(); if(e2.key==='Escape'){ inp.onblur=null; tsWrap.replaceChild(ts,inp); } };
      tsWrap.replaceChild(inp, ts);
      inp.focus(); inp.select();
    };
    tsWrap.appendChild(ts);
    row.appendChild(tsWrap);

    // 打轴圆圈
    const sb = document.createElement('button');
    sb.className='mt-ly-stamp'; sb.textContent='○';
    sb.onclick = () => stampLine(i);
    row.appendChild(sb);

    // 文字输入
    const inp = document.createElement('input');
    inp.type='text'; inp.className='mt-ly-inp'; inp.value=l.text;
    inp.oninput = () => lrcData[i].text = inp.value;
    inp.onkeydown = e => {
      if(e.key==='Enter'){ e.preventDefault(); addAfter(i); }
      if(e.key==='Tab'){
        e.preventDefault(); stampLine(i);
        const all=document.querySelectorAll('.mt-ly-inp');
        if(all[i+1]) all[i+1].focus();
      }
    };
    row.appendChild(inp);

    // 悬停操作
    const act = document.createElement('div');
    act.className='mt-ly-actions';
    act.innerHTML=`<button class="mt-ly-act update" onclick="mtLRC.updateTime(${i})">更新时间</button>`
                 +`<button class="mt-ly-act add"    onclick="mtLRC.addAfter(${i})">新增歌词</button>`
                 +`<button class="mt-ly-act del"    onclick="mtLRC.delLine(${i})">删除歌词</button>`;
    row.appendChild(act);
    wrap.appendChild(row);
  });
  $('mt-lrc-center').scrollTop = st;
}

function stampLine(i){ lrcData[i].time=audio.currentTime; renderLines(); }
function addAfter(i){
  lrcData.splice(i+1,0,{time:null,text:''});
  renderLines();
  setTimeout(()=>{ const all=document.querySelectorAll('.mt-ly-inp'); if(all[i+1]) all[i+1].focus(); },50);
}
function delLine(i){ lrcData.splice(i,1); renderLines(); }
function updateTime(i){ lrcData[i].time=audio.currentTime; renderLines(); }

/* 暴露给 inline onclick 使用 */
window.mtLRC = { stampLine, addAfter, delLine, updateTime };

/* 键盘快捷键 */
document.addEventListener('keydown', e => {
  if(!$('mt-panel-lrc').classList.contains('on')) return;
  const tag = document.activeElement.tagName;
  if(tag==='INPUT'||tag==='TEXTAREA') return;
  if(e.key===' '){ e.preventDefault(); audio.paused?audio.play():audio.pause(); }
  if(e.key==='ArrowLeft'){ e.preventDefault(); audio.currentTime=Math.max(0,audio.currentTime-3); }
  if(e.key==='ArrowRight'){ e.preventDefault(); audio.currentTime=Math.min(audio.duration||0,audio.currentTime+3); }
});

/* 点击 modal 背景关闭 */
['mt-modal-info','mt-modal-create'].forEach(id => {
  $(id).addEventListener('click', e => { if(e.target===e.currentTarget) e.currentTarget.classList.remove('open'); });
});


/* ── 教程系统 ── */
const TUT_KEY = 'mt_lrc_tut_done';

const tutSteps = [
  {
    icon: '🎵',
    title: '欢迎使用歌词编辑器',
    desc: '几步教你快速上手 LRC 时间轴打轴',
    items: [
      '支持导入 .lrc 歌词文件，或从零创建',
      '上传音频后可边播放边打时间轴',
      '导出标准 LRC 格式，可直接用于播放器'
    ]
  },
  {
    icon: '⬆',
    title: '步骤 1：准备音乐与歌词',
    desc: '从左侧栏开始操作',
    items: [
      '点「上传音乐」选择 MP3/M4A 等音频文件',
      '点「上传歌词」导入已有 .lrc 文件',
      '或点「创建歌词」输入纯文字歌词，每行一句'
    ]
  },
  {
    icon: '○',
    title: '步骤 2：打时间轴',
    desc: '播放音乐，对准每句歌词点击打轴',
    items: [
      '点顶部 ▶ 播放音乐',
      '点每行左边的圆圈 ○ 给该行打上当前时间',
      '快捷键：Tab 打轴并跳下一行，Space 播放/暂停，← → 快退快进 3 秒'
    ]
  },
  {
    icon: '⬇',
    title: '步骤 3：导出歌词',
    desc: '打好时间轴后下载 LRC 文件',
    items: [
      '点「add info」可填写歌手、歌名等信息',
      '右侧「偏移」可整体调整所有时间轴',
      '点左侧「下载歌词」导出 .lrc 文件'
    ]
  }
];

let tutIdx = 0;

function tutRender(){
  const step = tutSteps[tutIdx];
  $('mt-tut-icon').textContent = step.icon;
  $('mt-tut-step-label').textContent = '步骤 ' + (tutIdx+1) + ' / ' + tutSteps.length;
  $('mt-tut-title').textContent = step.title;
  $('mt-tut-desc').textContent = step.desc;

  const itemsEl = $('mt-tut-items');
  itemsEl.innerHTML = step.items.map(t =>
    `<div class="mt-tut-item"><div class="mt-tut-item-dot"></div><span>${t}</span></div>`
  ).join('');

  const dotsEl = $('mt-tut-dots');
  dotsEl.innerHTML = tutSteps.map((_,i) =>
    `<div class="mt-tut-dot${i===tutIdx?' active':''}"></div>`
  ).join('');

  const isLast = tutIdx === tutSteps.length - 1;
  $('mt-tut-next').textContent = isLast ? '开始使用 ✓' : '下一步 →';
  const atlas = $('mt-tut-atlas'); if(atlas) atlas.style.display = 'none';  // 图鉴只属于简谱教程
}

function tutOpen(){
  tutIdx = 0;
  tutRender();
  $('mt-tut').classList.add('open');
}
function tutClose(){
  $('mt-tut').classList.remove('open');
  localStorage.setItem(TUT_KEY, '1');
}

$('mt-tut-close').onclick = tutClose;
$('mt-tut-skip').onclick  = tutClose;
$('mt-tut-never').onclick = () => { localStorage.setItem(TUT_KEY,'1'); tutClose(); };
$('mt-tut-next').onclick  = () => {
  if(tutIdx < tutSteps.length - 1){ tutIdx++; tutRender(); }
  else tutClose();
};


/* ── 简谱编辑器教程 ── */
const TUT_KEY_JF = 'mt_jf_tut_done';

const tutStepsJF = [
  {
    icon: '♩',
    title: '欢迎使用简谱编辑器',
    desc: '快速了解如何用简谱编辑器编写乐谱',
    items: [
      '支持完整简谱（数字音符 1-7）输入',
      '可标注和弦、升降号、连音线',
      '导出 JSON 格式，方便保存与分享'
    ]
  },
  {
    icon: '🎼',
    title: '步骤 1：输入音符',
    desc: '用数字键盘输入简谱音符',
    items: [
      '数字 1-7 对应 Do-Si 七个音',
      '0 表示休止符，点击音符可加上下点（高低八度）',
      '双行简谱写法：上行/下行，例如 1/5',
      '左边面板选择调号、拍号与速度'
    ]
  },
  {
    icon: '🎵',
    title: '步骤 2：添加歌词与和弦',
    desc: '为每个音符标注文字与和弦',
    items: [
      '点击音符下方输入对应歌词',
      '点击音符上方输入和弦标记（如 C, Am, G7）',
      '支持临时记号 ♯ / ♭ / ♮'
    ]
  },
  {
    icon: '⌒',
    title: '步骤 3：连音与衔接',
    desc: '在「连音 · 连音符 · 拍号」里选择连接方式',
    items: [
      '普通 N 连接相邻两音；Shift+N 使用「往前」数字，默认 2，可改成 3、12 等',
      '~3 表示从记号向前数 3 个音位，连接到右侧下一个音；延音横线也算，空格和小节线不算',
      '多段无缝衔接：1 - - ~3 1 - - - ~4 1，中间的 1 不需要再套括号',
      '想看实际谱面和更多例子，可以打开「记号图鉴」'
    ]
  },
  {
    icon: '💾',
    title: '步骤 4：保存与导出',
    desc: '完成编辑后保存你的简谱',
    items: [
      '点「导出 JSON」保存为文件',
      '下次可点「导入 JSON」重新载入',
      '也可直接复制简谱字符串分享给他人'
    ]
  }
];

let tutIdxJF = 0;

function tutRenderJF(){
  const step = tutStepsJF[tutIdxJF];
  $('mt-tut-icon').textContent = step.icon;
  $('mt-tut-step-label').textContent = '步骤 ' + (tutIdxJF+1) + ' / ' + tutStepsJF.length;
  $('mt-tut-title').textContent = step.title;
  $('mt-tut-desc').textContent = step.desc;
  $('mt-tut-items').innerHTML = step.items.map(t =>
    `<div class="mt-tut-item"><div class="mt-tut-item-dot"></div><span>${t}</span></div>`
  ).join('');
  $('mt-tut-dots').innerHTML = tutStepsJF.map((_,i) =>
    `<div class="mt-tut-dot${i===tutIdxJF?' active':''}"></div>`
  ).join('');
  $('mt-tut-next').textContent = tutIdxJF === tutStepsJF.length-1 ? '开始使用 ✓' : '下一步 →';
  // 记号图鉴入口（只在简谱教程显示）→ 打开与 musictool.js 同目录的 教程.html
  const atlas = $('mt-tut-atlas');
  if(atlas){
    atlas.style.display = '';
    atlas.onclick = () => {
      const s = document.querySelector('script[src*="musictool.js"]');
      const url = s ? s.src.replace(/musictool\.js(\?.*)?$/, '教程.html') : '教程.html';
      window.open(url, '_blank', 'noopener');
    };
  }
}

function tutOpenJF(){
  tutIdxJF = 0;
  // Rebind next button for JF flow
  $('mt-tut-next').onclick = () => {
    if(tutIdxJF < tutStepsJF.length-1){ tutIdxJF++; tutRenderJF(); }
    else tutCloseJF();
  };
  $('mt-tut-close').onclick = tutCloseJF;
  $('mt-tut-skip').onclick  = tutCloseJF;
  tutRenderJF();
  $('mt-tut').classList.add('open');
}
function tutCloseJF(){
  $('mt-tut').classList.remove('open');
  localStorage.setItem(TUT_KEY_JF, '1');
  // Restore LRC handlers
  $('mt-tut-next').onclick  = () => { if(tutIdx < tutSteps.length-1){ tutIdx++; tutRender(); } else tutClose(); };
  $('mt-tut-close').onclick = tutClose;
  $('mt-tut-skip').onclick  = tutClose;
}

renderLines();

/* ── 持续隐藏侧边栏（防止动态插入） ── */
(function hideSidebar(){
  const SELECTORS = [
    'aside',
    '[class*="sidebar"]',
    '[class*="side-bar"]',
    '[id*="sidebar"]',
    '[id*="side-bar"]',
    '#header-menu',
    'footer',
    '.mt-10',
  ];
  function hideAll(){
    SELECTORS.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        el.style.setProperty('display','none','important');
        el.style.setProperty('width','0','important');
        el.style.setProperty('min-width','0','important');
        el.style.setProperty('visibility','hidden','important');
      });
    });
    // 让 section.mx-auto 保持单列
    document.querySelectorAll('section.mx-auto').forEach(el => {
      el.style.setProperty('grid-template-columns','1fr','important');
      el.style.setProperty('max-width','100%','important');
    });
  }
  hideAll();
  const observer = new MutationObserver(hideAll);
  observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['style','class'] });
})();

})();
