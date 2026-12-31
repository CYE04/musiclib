/* Isolated, optional staff rendering. No song or legacy score mutation. */
(function(root){
  'use strict';
  const loads=new Map();
  const version=new URL(document.currentScript?.src||location.href).searchParams.get('v');
  function script(base,file,globalName){
    if(root[globalName])return Promise.resolve(root[globalName]);
    const asset=new URL(file,base);
    if(version&&file!=='abcjs-basic-min.js')asset.searchParams.set('v',version);
    const url=asset.href;
    if(!loads.has(url))loads.set(url,new Promise((resolve,reject)=>{
      const node=document.createElement('script');node.src=url;
      node.onload=()=>{if(root[globalName])resolve(root[globalName]);else{loads.delete(url);node.remove();reject(new Error(file+' missing global'));}};
      node.onerror=()=>{loads.delete(url);node.remove();reject(new Error(file+' load failed'));};
      document.head.appendChild(node);
    }));
    return loads.get(url);
  }
  /* 坏小节角标：把「拍数对不上」的小节在谱面上标出来。
     abcjs 的 add_classes 会给每个元素挂 abcjs-mm<N>（N 是 0 基小节序号，
     实测个数与 IR 小节数一一对应），据此定位。
     角标是 absolute 覆盖层，不参与 abcjs 布局，也不改 SVG。 */
  function countBadMeasures(jp,ir){
    if(!jp||!ir)return 0;
    try{ const s=jp.summarize(ir); return (s&&s.rows)?s.rows.length:0; }catch(e){ return 0; }
  }

  function markBadMeasures(host,surface,jp,ir){
    let sum; try{ sum=jp.summarize(ir); }catch(e){ return; }
    if(!sum||!sum.rows||!sum.rows.length)return;
    const svg=surface.querySelector('svg'); if(!svg)return;
    const layer=document.createElement('div');
    layer.className='ml-staff-warn-layer';
    const hostRect=host.getBoundingClientRect();
    let placed=0;
    sum.rows.forEach(r=>{
      const els=surface.querySelectorAll('.abcjs-mm'+(r.no-1));
      if(!els.length)return;
      let left=Infinity,top=Infinity;
      els.forEach(e=>{ const b=e.getBoundingClientRect(); if(!b.width&&!b.height)return;
        if(b.left<left)left=b.left; if(b.top<top)top=b.top; });
      if(!isFinite(left))return;
      const dot=document.createElement('span');
      dot.className='ml-staff-warn';
      dot.textContent='!';
      dot.title='第 '+r.no+' 小节：实际 '+r.beats+' 拍，应有 '+r.expected+' 拍（'+r.cat+'）';
      dot.style.left=Math.round(left-hostRect.left)+'px';
      dot.style.top=Math.round(top-hostRect.top-14)+'px';
      layer.appendChild(dot); placed++;
    });
    if(placed)host.appendChild(layer);
  }

  const A4_RATIO=297/210,SIDE_PAD=64,FOOTER_H=112,AVAIL_W2000=2000-SIDE_PAD*2;
  const PAPER_WIDTH=794,PAPER_MARGIN=24,LAYOUT_WIDTH=PAPER_WIDTH-2*PAPER_MARGIN;
  const CONTENT_RATIO=(PAPER_WIDTH*A4_RATIO-2*PAPER_MARGIN)/LAYOUT_WIDTH;
  function ensureStaffA4Css(){
    if(typeof document==='undefined'||document.getElementById('cecp-staff-a4-css'))return;
    const st=document.createElement('style');
    st.id='cecp-staff-a4-css';
    st.textContent=[
      '.ml-staff-page{position:relative;box-sizing:border-box;overflow:hidden;background:#f7f4ee;color:#241C17;border:1px solid #E9E0D8;border-radius:8px;}',
      '.ml-staff-page[hidden]{display:none !important;}',
      '.ml-staff-page-foot-pagenum{position:absolute;right:64px;top:51px;transform:translateY(-50%);font-size:24px;font-weight:500;line-height:1;color:#51483f;white-space:nowrap;}',
      '.ml-staff-surface .sw-page-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border:1px solid #E9E0D8;border-radius:8px;background:rgba(247,244,238,0.92);color:#241C17;font-family:"Noto Sans SC","PingFang SC",sans-serif;font-size:12px;}',
      '.ml-staff-surface .sw-page-bar-nav{display:inline-flex;align-items:center;gap:6px;}',
      '.ml-staff-surface .sw-page-bar-count{min-width:44px;text-align:center;font-weight:600;font-variant-numeric:tabular-nums;}',
      '.ml-staff-surface .sw-page-bar-btn{border:1px solid #D9CFC4;background:#fff;color:#241C17;border-radius:6px;padding:3px 9px;font-size:12px;line-height:1.4;cursor:pointer;}',
      '.ml-staff-surface .sw-page-bar-btn[aria-pressed="true"]{background:#241C17;color:#fff;border-color:#241C17;}',
      '.ml-staff-surface .sw-page-bar-btn:disabled{opacity:.4;cursor:default;}',
      '.ml-staff-page-wm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:60%;max-height:40%;object-fit:contain;opacity:0.09;pointer-events:none;z-index:0;background:transparent !important;background-color:transparent !important;border:0 !important;box-shadow:none !important;border-radius:0 !important;margin:0 !important;padding:0 !important;}',
      '.ml-staff-page-head{position:absolute;top:0;left:0;width:2000px;transform-origin:left top;pointer-events:none;z-index:1;color:#241C17;}',
      '.ml-staff-page-head-line{position:absolute;left:50%;transform:translate(-50%,-50%);max-width:1760px;white-space:nowrap;text-align:center;line-height:1;}',
      '.ml-staff-page-head-line.is-title{font-family:"Noto Serif SC","Songti SC",serif;font-weight:700;font-size:58px;}',
      '.ml-staff-page-head-line.is-en{font-family:"Noto Sans SC",sans-serif;font-weight:500;font-size:30px;}',
      '.ml-staff-page-head-line.is-artist{font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:500;font-size:27px;}',
      '.ml-staff-page-head-line.is-sub{font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:400;font-size:24px;}',
      '.ml-staff-page-head-left,.ml-staff-page-head-right{position:absolute;transform:translateY(-50%);font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:500;font-size:24px;line-height:1;white-space:nowrap;}',
      '.ml-staff-page-head-left{text-align:left;}',
      '.ml-staff-page-head-right{text-align:right;}',
      '.ml-staff-page-foot{position:absolute;left:0;bottom:0;width:2000px;height:112px;transform-origin:left bottom;pointer-events:none;z-index:1;color:#51483f;font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:400;}',
      '.ml-staff-page-foot-1,.ml-staff-page-foot-2{position:absolute;left:50%;transform:translate(-50%,-50%);white-space:nowrap;line-height:1;text-align:center;}',
      '.ml-staff-page-foot-1{top:34px;font-size:24px;}',
      '.ml-staff-page-foot-2{top:68px;font-size:22px;}',
      '.ml-staff-page-content{position:absolute;z-index:1;overflow:hidden;color:#241C17;}'
    ].join('');
    (document.head||document.documentElement).appendChild(st);
  }
  function songCreditLines(song){
    const lyricist=String(song.lyricist||'').trim(),composer=String(song.composer||'').trim();
    if(lyricist&&lyricist===composer)return ['词曲：'+lyricist];
    return [lyricist?'作词：'+lyricist:'',composer?'作曲：'+composer:''].filter(Boolean);
  }
  function wrapHeaderLines(ctx,text,width){
    const lines=[];let line='';
    for(const ch of String(text||'')){
      if(ch==='\n'||ctx.measureText(line+ch).width>width){
        if(line)lines.push(line);
        line=ch==='\n'?'':ch;
      }else{
        line+=ch;
      }
    }
    if(line)lines.push(line);
    return lines;
  }
  function computeStaffHeaderMetrics(song,opts){
    song=song||{};
    opts=opts||{};
    const pageIndex=Math.max(0,opts.pageIndex|0);
    const totalPages=Math.max(1,opts.totalPages|0);
    const compact=totalPages>1&&pageIndex>0;
    const pageLabel=totalPages>1?((pageIndex+1)+' / '+totalPages):'';
    if(compact){
      return {compact:true,title:String(song.title||''),center:[],authors:[],sideGap:0,lastCenterY:48,metadataY:48,headerHeight:96,footerHeight:FOOTER_H,pageLabel};
    }
    if(!computeStaffHeaderMetrics._ctx){
      const c=document.createElement('canvas');
      computeStaffHeaderMetrics._ctx=c.getContext('2d');
    }
    const ctx=computeStaffHeaderMetrics._ctx;
    const center=[];let centerY=60;
    const headingRows=[
      [song.title||'','700 58px "Noto Serif SC","Songti SC",serif',70,'title'],
      [song.titleEn,'500 30px "Noto Sans SC",sans-serif',40,'en'],
      [song.artist,'500 27px "Noto Sans SC","PingFang SC",sans-serif',38,'artist'],
      [song.sub,'400 24px "Noto Sans SC","PingFang SC",sans-serif',32,'sub']
    ];
    for(const [text,font,height,kind] of headingRows){
      if(!text)continue;
      if(ctx)ctx.font=font;
      const lines=ctx?wrapHeaderLines(ctx,text,2000-240):[String(text)];
      for(const line of lines){center.push({text:line,font,y:centerY,kind});centerY+=height;}
    }
    if(ctx)ctx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
    const authors=songCreditLines(song).flatMap(line=>ctx?wrapHeaderLines(ctx,line,650):[line]);
    const sideGap=36,lastCenterY=center.length?center[center.length-1].y:60;
    const leftRows=song.bpm?2:1,sideRows=Math.max(leftRows,authors.length,1);
    const metadataY=Math.max(66,lastCenterY-(sideRows-1)*sideGap);
    const sideBottomY=metadataY+(sideRows-1)*sideGap;
    const headerHeight=Math.max(lastCenterY,sideBottomY)+48;
    return {compact:false,title:String(song.title||''),center,authors,sideGap,lastCenterY,metadataY,headerHeight,footerHeight:FOOTER_H,pageLabel};
  }
  function stripAbcNativeHeader(rendered){
    rendered.querySelectorAll('.abcjs-title,.abcjs-subtitle,.abcjs-composer,.abcjs-tempo,[data-name="title"],[data-name="subtitle"],[data-name="composer"],[data-name="tempo"]').forEach(el=>el.remove());
    Array.from(rendered.querySelectorAll('svg')).forEach(svg=>{
      if(!svg.querySelector('.abcjs-staff')&&!svg.querySelector('path,text,line,rect,circle,polygon,polyline')){
        const slot=svg.parentElement;
        svg.remove();
        if(slot&&slot.classList.contains('ml-staff-sys-slot')&&!slot.children.length)slot.remove();
      }
    });
    const firstStaffSvg=Array.from(rendered.querySelectorAll('svg')).find(svg=>svg.querySelector('.abcjs-staff'));
    if(firstStaffSvg){
      const vb=firstStaffSvg.viewBox&&firstStaffSvg.viewBox.baseVal;
      if(vb&&vb.height>0){
        try{
          const bbox=firstStaffSvg.getBBox();
          const topMargin=bbox.y-vb.y;
          if(bbox.height>0&&topMargin>10){
            const newY=bbox.y-6;
            const trim=newY-vb.y;
            if(trim>0&&vb.height-trim>20){
              const newH=vb.height-trim;
              firstStaffSvg.setAttribute('viewBox',vb.x+' '+newY.toFixed(2)+' '+vb.width+' '+newH.toFixed(2));
              const hAttr=firstStaffSvg.getAttribute('height');
              if(hAttr&&/^[0-9.]+(?:px)?$/.test(hAttr)){
                firstStaffSvg.setAttribute('height',(parseFloat(hAttr)*(newH/vb.height)).toFixed(2));
              }
            }
          }
        }catch(_){}
      }
    }
  }
  const SEC_LABEL_COLORS=[
    ['pre-chorus','prechorus','pre chorus','前副歌','导歌','#0d9488'],
    ['chorus','副歌','#e8590c'],
    ['verse','主歌','#2f6fdb'],
    ['bridge','桥段','桥','#7c3aed'],
    ['intro','前奏','#6b7280'],
    ['outro','ending','尾奏','尾声','#b45309']
  ];
  const SEC_LABEL_FALLBACK=['#db2777','#0891b2','#4f46e5','#65a30d','#9333ea','#0284c7'];
  function secLabelColor(text){
    const t=String(text||'').toLowerCase();
    for(let i=0;i<SEC_LABEL_COLORS.length;i++){
      const grp=SEC_LABEL_COLORS[i];
      for(let j=0;j<grp.length-1;j++){
        if(grp[j]&&t.indexOf(grp[j])>=0)return grp[grp.length-1];
      }
    }
    let h=0;
    for(let k=0;k<t.length;k++)h=(h*31+t.charCodeAt(k))%997;
    return SEC_LABEL_FALLBACK[h%SEC_LABEL_FALLBACK.length];
  }
  function maxMeasuresPerLine(ir){
    const counts=new Map();
    (ir&&ir.sections||[]).forEach(sec=>(sec.measures||[]).forEach(m=>{
      if(!m.events||!m.events.length)return;
      const k=m.srcLine||('sec:'+sec.si);
      counts.set(k,(counts.get(k)||0)+1);
    }));
    let max=0;
    counts.forEach(v=>{if(v>max)max=v;});
    return max;
  }
  function fitHeaderTexts(rendered,scoreWidth){
    const maxW=scoreWidth-16;
    if(maxW<=80)return;
    rendered.querySelectorAll('svg').forEach(svg=>{
      if(svg.querySelector('.abcjs-staff'))return;
      svg.querySelectorAll('text').forEach(t=>{
        let b;try{b=t.getBBox();}catch(_){return;}
        if(!b||b.width<=maxW)return;
        const cur=parseFloat(t.getAttribute('font-size')||getComputedStyle(t).fontSize)||13;
        const next=Math.max(9,cur*maxW/b.width);
        t.style.fontSize=next.toFixed(2)+'px';
        t.querySelectorAll('tspan').forEach(sp=>{
          if(sp.getAttribute('font-size')||sp.style.fontSize)sp.style.fontSize=next.toFixed(2)+'px';
        });
        try{
          if(t.getBBox().width>maxW){
            t.setAttribute('textLength',String(Math.floor(maxW)));
            t.setAttribute('lengthAdjust','spacingAndGlyphs');
          }
        }catch(_){}
      });
    });
  }
  function renderSectionLabels(rendered,ir,scoreWidth,useWrap){
    const allLabels=(ir&&ir.sections||[]).flatMap(sec=>sec.labels||[]);
    if(!allLabels.length)return;
    const svgs=Array.from(rendered.querySelectorAll('svg'));
    const staffSvgs=svgs.filter(svg=>svg.querySelector('.abcjs-staff'));
    const mmInfo=new Map();
    const orderedMm=[];
    staffSvgs.forEach(svg=>{
      svg.querySelectorAll('.abcjs-note, .abcjs-rest').forEach(el=>{
        const m=String(el.getAttribute('class')||'').match(/abcjs-mm\d+/g);
        if(!m)return;
        m.forEach(cls=>{
          if(!mmInfo.has(cls)){mmInfo.set(cls,{svg,cls});orderedMm.push(cls);}
        });
      });
    });
    const measureMap=new Map();
    const nonEmptyMeasures=[];
    const orderedSrcLines=[];
    (ir.sections||[]).forEach(sec=>(sec.measures||[]).forEach(m=>{
      if(!m.events||!m.events.length)return;
      nonEmptyMeasures.push(m);
      if(m.srcLine&&(!orderedSrcLines.length||orderedSrcLines[orderedSrcLines.length-1]!==m.srcLine)){
        if(orderedSrcLines.indexOf(m.srcLine)<0)orderedSrcLines.push(m.srcLine);
      }
    }));
    if(orderedMm.length===nonEmptyMeasures.length){
      nonEmptyMeasures.forEach((m,i)=>{
        const info=mmInfo.get(orderedMm[i]);
        if(info)measureMap.set(m.no,{svg:info.svg,cls:info.cls,measure:m});
      });
    }else{
      nonEmptyMeasures.forEach(m=>{
        const cls='abcjs-mm'+(m.no-1);
        const info=mmInfo.get(cls);
        if(info)measureMap.set(m.no,{svg:info.svg,cls:info.cls,measure:m});
      });
    }
    const srcLineSvg=new Map();
    if(!useWrap&&orderedSrcLines.length===staffSvgs.length){
      orderedSrcLines.forEach((sl,i)=>srcLineSvg.set(sl,staffSvgs[i]));
    }else{
      nonEmptyMeasures.forEach(m=>{
        if(!m.srcLine||srcLineSvg.has(m.srcLine))return;
        const info=measureMap.get(m.no);
        if(info)srcLineSvg.set(m.srcLine,info.svg);
      });
    }
    const bySvg=new Map();
    allLabels.forEach(lb=>{
      const info=lb.measureNo!=null?measureMap.get(lb.measureNo):null;
      const svg=(info&&info.svg)||srcLineSvg.get(lb.srcLine);
      if(!svg)return;
      if(!bySvg.has(svg))bySvg.set(svg,[]);
      bySvg.get(svg).push({lb,mmCls:info?info.cls:null,measure:info?info.measure:null});
    });
    if(!bySvg.size)return;
    const renderedRect=rendered.getBoundingClientRect();
    bySvg.forEach((entries,svg)=>{
      let sysNode=svg;
      while(sysNode&&sysNode.parentElement!==rendered)sysNode=sysNode.parentElement;
      if(!sysNode)return;
      const staffEl=svg.querySelector('.abcjs-staff');
      const staffBox=staffEl?staffEl.getBoundingClientRect():svg.getBoundingClientRect();
      const staffLeft=Math.max(0,staffBox.left-renderedRect.left);
      const staffRight=Math.min(scoreWidth,staffBox.right-renderedRect.left);
      const firstEv=svg.querySelector('.abcjs-note, .abcjs-rest');
      const musicLeft=firstEv?Math.max(staffLeft,firstEv.getBoundingClientRect().left-renderedRect.left-4):staffLeft;
      const musicW=Math.max(80,staffRight-musicLeft);
      const row=document.createElement('div');
      row.className='ml-staff-label-row';
      row.style.cssText='position:relative;width:'+scoreWidth+'px;height:20px;margin:2px 0 -4px;pointer-events:none;box-sizing:border-box;';
      rendered.insertBefore(row,sysNode);
      const items=entries.map((entry,idx)=>{
        const lb=entry.lb;
        const pill=document.createElement('span');
        const jump=lb.style==='jump';
        pill.className='ml-staff-label'+(jump?' ml-staff-label-jump':'');
        const color=secLabelColor(lb.text);
        const base='position:absolute;top:1px;display:inline-block;white-space:nowrap;line-height:1.35;font-size:11px;padding:1px 8px;border-radius:999px;box-sizing:border-box;letter-spacing:0.3px;';
        pill.style.cssText=jump
          ?(base+'font-style:italic;font-weight:600;color:'+color+';border:1px solid '+color+';background:rgba(247,244,238,0.92);')
          :(base+'font-weight:700;color:#ffffff;border:1px solid '+color+';background:'+color+';');
        pill.textContent=lb.text;
        row.appendChild(pill);
        const pillW=pill.offsetWidth||40;
        let x=null;
        if(entry.mmCls){
          const evEls=Array.from(svg.querySelectorAll('.'+entry.mmCls+'.abcjs-note, .'+entry.mmCls+'.abcjs-rest'));
          const barEls=Array.from(svg.querySelectorAll('.'+entry.mmCls+'.abcjs-bar'));
          if(lb.atBarEnd||lb.atEnd){
            const tgt=barEls.length?barEls[barEls.length-1]:(evEls.length?evEls[evEls.length-1]:null);
            if(tgt){
              const bx=tgt.getBoundingClientRect().right-renderedRect.left;
              x=(bx>staffRight-pillW*0.5)?(bx-pillW):(bx-pillW*0.7);
            }
          }else if(lb.eventIdx!=null&&evEls.length){
            let svgIdx=0;
            const evs=(entry.measure&&entry.measure.events)||[];
            for(let k=0;k<lb.eventIdx&&k<evs.length;k++){
              svgIdx+=(evs[k].pieces&&evs[k].pieces.length)||1;
            }
            svgIdx=Math.max(0,Math.min(evEls.length-1,svgIdx));
            x=evEls[svgIdx].getBoundingClientRect().left-renderedRect.left;
          }else if(evEls.length){
            x=evEls[0].getBoundingClientRect().left-renderedRect.left;
          }
        }
        if(x===null)x=musicLeft+(lb.xRatio||0)*musicW;
        return {pill,pillW,x:Math.max(staffLeft,Math.min(staffRight-pillW,x)),idx};
      });
      items.sort((a,b)=>(a.x-b.x)||(a.idx-b.idx));
      for(let i=1;i<items.length;i++){
        items[i].x=Math.max(items[i].x,items[i-1].x+items[i-1].pillW+6);
      }
      if(items.length){
        const last=items[items.length-1];
        if(last.x+last.pillW>staffRight){
          last.x=Math.max(staffLeft,staffRight-last.pillW);
          for(let i=items.length-2;i>=0;i--){
            items[i].x=Math.max(staffLeft,Math.min(items[i].x,items[i+1].x-items[i].pillW-6));
          }
        }
      }
      items.forEach(it=>{it.pill.style.left=Math.round(it.x)+'px';});
    });
  }
  function sampleCubicBBox(x0,y0,c1x,c1y,c2x,c2y,x1,y1,acc){
    for(let i=0;i<=20;i++){
      const t=i/20,mt=1-t;
      const mt2=mt*mt,t2=t*t;
      const a=mt2*mt,b=3*mt2*t,c=3*mt*t2,d=t2*t;
      const x=a*x0+b*c1x+c*c2x+d*x1;
      const y=a*y0+b*c1y+c*c2y+d*y1;
      if(x<acc.minX)acc.minX=x;if(x>acc.maxX)acc.maxX=x;
      if(y<acc.minY)acc.minY=y;if(y>acc.maxY)acc.maxY=y;
    }
  }
  function slurPathBBox(n){
    const acc={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
    sampleCubicBBox(n[0],n[1],n[2],n[3],n[4],n[5],n[6],n[7],acc);
    if(n.length>=14)sampleCubicBBox(n[6],n[7],n[8],n[9],n[10],n[11],n[12],n[13],acc);
    return acc;
  }
  function formatAbcSlurPath(n){
    const f=v=>Number(v.toFixed(2));
    if(n.length>=14){
      return 'M '+f(n[0])+' '+f(n[1])+' C '+f(n[2])+' '+f(n[3])+' '+f(n[4])+' '+f(n[5])+' '+f(n[6])+' '+f(n[7])+' C '+f(n[8])+' '+f(n[9])+' '+f(n[10])+' '+f(n[11])+' '+f(n[12])+' '+f(n[13])+' z';
    }
    return 'M '+f(n[0])+' '+f(n[1])+' C '+f(n[2])+' '+f(n[3])+' '+f(n[4])+' '+f(n[5])+' '+f(n[6])+' '+f(n[7]);
  }
  function clearStaffSlurLyricCollisions(rendered){
    const slots=Array.from(rendered.querySelectorAll('.ml-staff-sys-slot'));
    slots.forEach(s=>{s.style.marginTop='';});
    for(let i=1;i<slots.length;i++){
      const prevLys=slots[i-1].querySelectorAll('text.abcjs-lyric, text[data-name="lyric"]');
      let prevBot=-Infinity;
      prevLys.forEach(el=>{const r=el.getBoundingClientRect();if(r.height>0)prevBot=Math.max(prevBot,r.bottom);});
      if(!isFinite(prevBot))continue;
      const curTopEls=slots[i].querySelectorAll('path[data-name="slur"], path[data-name="tie"], .abcjs-note');
      let curTop=Infinity;
      curTopEls.forEach(el=>{const r=el.getBoundingClientRect();if(r.height>0)curTop=Math.min(curTop,r.top);});
      if(isFinite(curTop)&&curTop<prevBot+4){
        slots[i].style.marginTop=Math.ceil((prevBot+4)-curTop)+'px';
      }
    }
    const allLyricRects=[];
    rendered.querySelectorAll('text.abcjs-lyric, text[data-name="lyric"]').forEach(el=>{
      const r=el.getBoundingClientRect();
      if(r.width>0&&r.height>0)allLyricRects.push(r);
    });
    if(!allLyricRects.length)return;
    const svgs=Array.from(rendered.querySelectorAll('svg')).filter(svg=>svg.querySelector('.abcjs-staff'));
    svgs.forEach(svg=>{
      const ctm=svg.getScreenCTM&&svg.getScreenCTM();
      if(!ctm)return;
      let inv;try{inv=ctm.inverse();}catch(_){return;}
      const localLyrics=allLyricRects.map(r=>{
        const p0=svg.createSVGPoint();p0.x=r.left;p0.y=r.top;
        const p1=svg.createSVGPoint();p1.x=r.right;p1.y=r.bottom;
        const l0=p0.matrixTransform(inv),l1=p1.matrixTransform(inv);
        return {lx0:Math.min(l0.x,l1.x),lx1:Math.max(l0.x,l1.x),ly0:Math.min(l0.y,l1.y),ly1:Math.max(l0.y,l1.y)};
      });
      svg.querySelectorAll('path[data-name="slur"], path[data-name="tie"]').forEach(path=>{
        const raw=(path.getAttribute('d')||'').match(/[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
        if(!raw||(raw.length!==8&&raw.length!==14))return;
        const n=raw.map(Number);
        const origB=slurPathBBox(n);
        const isUp=((n[3]+n[5])/2)<((n[1]+n[7])/2);
        const hits=localLyrics.filter(ly=>Math.min(origB.maxX+1.5,ly.lx1)-Math.max(origB.minX-1.5,ly.lx0)>1);
        if(!hits.length)return;
        let changed=false;
        if(isUp){
          const endRef=Math.max(n[1],n[7]);
          let maxLyBot=-Infinity;
          hits.forEach(ly=>{
            if(((ly.ly0+ly.ly1)/2)<endRef&&origB.minY<ly.ly1+3.5){
              maxLyBot=Math.max(maxLyBot,ly.ly1);
            }
          });
          if(!isFinite(maxLyBot))return;
          const ceilY=maxLyBot+3.5;
          if(n[1]<ceilY+1.5){n[1]=ceilY+1.5;if(n.length>=14)n[13]=n[1];changed=true;}
          if(n[7]<ceilY+1.5){n[7]=ceilY+1.5;changed=true;}
          const maxTipY=Math.max(n[1],n[7]);
          for(let it=0;it<6;it++){
            const cur=slurPathBBox(n);
            if(cur.minY>=ceilY-0.05)break;
            const delta=(ceilY-cur.minY)/0.72;
            const t1=n.length>=14?(n[11]-n[3]):0,t2=n.length>=14?(n[9]-n[5]):0;
            n[3]=Math.min(maxTipY+2,n[3]+delta);
            n[5]=Math.min(maxTipY+2,n[5]+delta);
            if(n.length>=14){n[11]=n[3]+t1;n[9]=n[5]+t2;}
            changed=true;
          }
          const fin=slurPathBBox(n);
          if(fin.minY<ceilY-0.05){
            const sh=ceilY-fin.minY;
            n[1]+=sh;n[3]+=sh;n[5]+=sh;n[7]+=sh;
            if(n.length>=14){n[9]+=sh;n[11]+=sh;n[13]+=sh;}
            changed=true;
          }
        }else{
          const endRef=Math.min(n[1],n[7]);
          let minLyTop=Infinity;
          hits.forEach(ly=>{
            if(((ly.ly0+ly.ly1)/2)>endRef&&origB.maxY>ly.ly0-3.5){
              minLyTop=Math.min(minLyTop,ly.ly0);
            }
          });
          if(!isFinite(minLyTop))return;
          const floorY=minLyTop-3.5;
          if(n[1]>floorY-1.5){n[1]=floorY-1.5;if(n.length>=14)n[13]=n[1];changed=true;}
          if(n[7]>floorY-1.5){n[7]=floorY-1.5;changed=true;}
          const minTipY=Math.min(n[1],n[7]);
          for(let it=0;it<6;it++){
            const cur=slurPathBBox(n);
            if(cur.maxY<=floorY+0.05)break;
            const delta=(cur.maxY-floorY)/0.72;
            const t1=n.length>=14?(n[3]-n[11]):0,t2=n.length>=14?(n[5]-n[9]):0;
            n[3]=Math.max(minTipY-2,n[3]-delta);
            n[5]=Math.max(minTipY-2,n[5]-delta);
            if(n.length>=14){n[11]=n[3]-t1;n[9]=n[5]-t2;}
            changed=true;
          }
          const fin=slurPathBBox(n);
          if(fin.maxY>floorY+0.05){
            const sh=fin.maxY-floorY;
            n[1]-=sh;n[3]-=sh;n[5]-=sh;n[7]-=sh;
            if(n.length>=14){n[9]-=sh;n[11]-=sh;n[13]-=sh;}
            changed=true;
          }
        }
        if(changed)path.setAttribute('d',formatAbcSlurPath(n));
      });
    });
  }
  function collectStaffUnits(rendered,ir,isMulti,useWrap){
    const rawKids=Array.from(rendered.children);
    const units=[];
    for(let i=0;i<rawKids.length;i++){
      const node=rawKids[i];
      if(node.classList.contains('ml-staff-label-row')){
        const next=rawKids[i+1];
        if(next&&!next.classList.contains('ml-staff-label-row')){
          units.push({labelRow:node,node:next});
          i++;
        }
      }else{
        units.push({labelRow:null,node});
      }
    }
    const lineMeta=[];
    const measureMeta=new Map();
    if(isMulti&&Array.isArray(ir&&ir.systems)){
      let lastSec=-1;
      ir.systems.forEach(sys=>{
        const secStart=sys.si!==lastSec;
        lastSec=sys.si;
        lineMeta.push({srcLine:sys.srcLine,pageBreak:!!sys.pageBreak,secStart});
      });
    }else{
      const seenLine=new Set();
      let lastSec=-1;
      (ir&&ir.sections||[]).forEach(sec=>{
        (sec.measures||[]).forEach(m=>{
          if(!m.events||!m.events.length)return;
          const sl=m.srcLine||('sec:'+sec.si);
          const isNewLine=!seenLine.has(sl);
          const secStart=isNewLine&&sec.si!==lastSec;
          if(isNewLine){
            seenLine.add(sl);
            lastSec=sec.si;
            lineMeta.push({srcLine:sl,pageBreak:!!m.pageBreak,secStart});
          }
          measureMeta.set('abcjs-mm'+(m.no-1),{pageBreak:!!m.pageBreak,secStart,srcLine:sl});
        });
      });
    }
    const baseRect=rendered.getBoundingClientRect();
    let prevBottom=baseRect.top;
    const seenPb=new Set();
    return units.map((u,idx)=>{
      const topNode=u.labelRow||u.node;
      const rTop=topNode.getBoundingClientRect().top;
      const rBot=u.node.getBoundingClientRect().bottom;
      const h=Math.max(1,rBot-Math.min(rTop,prevBottom));
      const tightH=Math.max(1,rBot-rTop);
      prevBottom=Math.max(prevBottom,rBot);
      let pageBreak=false,secStart=false,srcLine='';
      if(!useWrap&&lineMeta.length===units.length){
        const lm=lineMeta[idx];
        pageBreak=!!lm.pageBreak;secStart=!!lm.secStart;srcLine=lm.srcLine||'';
      }else if(!useWrap&&idx<lineMeta.length){
        const lm=lineMeta[idx];
        pageBreak=!!lm.pageBreak;secStart=!!lm.secStart;srcLine=lm.srcLine||'';
      }else{
        const els=u.node.querySelectorAll('.abcjs-note,.abcjs-rest');
        for(const el of els){
          const ms=String(el.getAttribute('class')||'').match(/abcjs-mm\d+/g)||[];
          for(const cls of ms){
            const mm=measureMeta.get(cls);
            if(!mm)continue;
            if(!srcLine)srcLine=mm.srcLine;
            if(mm.secStart)secStart=true;
            if(mm.pageBreak&&!seenPb.has(mm.srcLine)){pageBreak=true;seenPb.add(mm.srcLine);}
          }
        }
      }
      return {labelRow:u.labelRow,node:u.node,height:idx===0?tightH:h,tightH,pageBreak:idx>0&&pageBreak,secStart,srcLine};
    });
  }
  function partitionStaffUnits(units,availH1,availHCont,autoSplit){
    const n=units.length;
    if(!n)return [];
    const groups=[];let cur=[];
    for(let i=0;i<n;i++){
      if(i>0&&units[i].pageBreak){if(cur.length)groups.push(cur);cur=[i];}
      else cur.push(i);
    }
    if(cur.length)groups.push(cur);
    const sliceH=(grp,s,e)=>{
      let sum=0;
      for(let k=s;k<e;k++)sum+=(k===s?units[grp[k]].tightH:units[grp[k]].height);
      return sum;
    };
    const splitAuto=(grp,firstH)=>{
      const totalH=sliceH(grp,0,grp.length);
      if(totalH<=firstH||grp.length<=1)return [grp.slice()];
      const est=1+Math.ceil(Math.max(0,totalH-firstH)/availHCont);
      const out=[];let pos=0;
      while(pos<grp.length){
        const avail=out.length===0?firstH:availHCont;
        const left=Math.max(1,est-out.length);
        const restH=sliceH(grp,pos,grp.length);
        if(left<=1&&restH<=avail){out.push(grp.slice(pos));break;}
        const target=Math.min(avail,restH/left);
        let maxCut=pos+1;
        for(let j=pos;j<grp.length;j++){
          if(j===pos||sliceH(grp,pos,j+1)<=avail)maxCut=j+1;
          else break;
        }
        if(maxCut>=grp.length){out.push(grp.slice(pos));break;}
        let secCut=-1,secDist=Infinity,nearCut=maxCut,nearDist=Infinity;
        for(let c=pos+1;c<=maxCut;c++){
          const ch=sliceH(grp,pos,c),d=Math.abs(ch-target);
          if(d<nearDist){nearDist=d;nearCut=c;}
          if(units[grp[c]].secStart&&ch>=Math.min(target*0.62,avail*0.55)&&d<secDist){secDist=d;secCut=c;}
        }
        let cut=secCut>pos?secCut:nearCut;
        if(cut>=grp.length)cut=maxCut;
        if(grp.length-cut===1&&cut-pos>=3){
          if(sliceH(grp,pos,grp.length)<=avail)cut=grp.length;
          else cut--;
        }
        out.push(grp.slice(pos,cut));
        pos=cut;
      }
      return out;
    };
    const pages=[];
    for(const grp of groups){
      const avail=pages.length===0?availH1:availHCont;
      if(autoSplit&&sliceH(grp,0,grp.length)>avail){
        pages.push(...splitAuto(grp,avail));
      }else{
        pages.push(grp);
      }
    }
    return pages;
  }
  function fitPaper(surface,width){
    const pages=Array.from(surface.querySelectorAll('.ml-staff-page'));
    if(!pages.length)return;
    const baseMeta=surface._staffMeta;
    const sharedScale=baseMeta&&baseMeta.sharedScale!=null?baseMeta.sharedScale:null;
    let commonScale=Infinity;
    const metrics=pages.map(page=>{
      const meta=page._staffMeta||baseMeta;
      const content=page.querySelector('.ml-staff-page-content');
      const canvas=page.querySelector('.ml-staff-canvas');
      const head=page.querySelector('.ml-staff-page-head');
      const foot=page.querySelector('.ml-staff-page-foot');
      page.style.width=width+'px';page.style.height=(width*A4_RATIO)+'px';
      page.style.padding='0';
      const pInnerW=page.clientWidth||width;
      const pInnerH=page.clientHeight||(width*A4_RATIO);
      const pScale=pInnerW/2000;
      const headerH=meta?meta.hdr.headerHeight:120;
      const contentW=AVAIL_W2000*pScale;
      const contentH=Math.max(1,Math.min((meta?meta.availH2000:(2000*A4_RATIO-240))*pScale,pInnerH-(headerH+FOOTER_H)*pScale));
      content.style.left=(SIDE_PAD*pScale).toFixed(2)+'px';
      content.style.top=(headerH*pScale).toFixed(2)+'px';
      content.style.width=contentW.toFixed(2)+'px';
      content.style.height=contentH.toFixed(2)+'px';
      const scoreWidth=Number(canvas.dataset.staffWidth)||1;
      const scoreHeight=Number(canvas.dataset.staffHeight)||1;
      const effCW=page.hidden?contentW:(content.clientWidth||contentW);
      const effCH=page.hidden?contentH:(content.clientHeight||contentH);
      const s=Math.min(effCW/scoreWidth,effCH/scoreHeight);
      if(s<commonScale)commonScale=s;
      return {page,meta,content,effCW,canvas,head,foot,pScale,headerH,scoreWidth,scale:s};
    });
    const useUniform=pages.length>1&&isFinite(commonScale)&&commonScale>0;
    metrics.forEach(m=>{
      const scale=sharedScale!=null?sharedScale:(useUniform?commonScale:m.scale);
      m.canvas.style.transform='scale('+scale+')';
      m.canvas.style.left=Math.max(0,(m.effCW-m.scoreWidth*scale)/2)+'px';
      if(m.head){
        m.head.style.height=m.headerH+'px';
        m.head.style.transform='scale('+m.pScale+')';
        const pgRect=m.page.getBoundingClientRect();
        const staffBoxes=Array.from(m.page.querySelectorAll('.abcjs-staff'),n=>n.getBoundingClientRect()).filter(b=>b.width>0);
        const left2000=(staffBoxes.length&&pgRect.width>0)?Math.min(220,Math.max(40,(Math.min(...staffBoxes.map(b=>b.left))-pgRect.left)/m.pScale)):SIDE_PAD;
        const right2000=(staffBoxes.length&&pgRect.width>0)?Math.min(220,Math.max(40,(pgRect.right-Math.max(...staffBoxes.map(b=>b.right)))/m.pScale)):SIDE_PAD;
        m.head.querySelectorAll('.ml-staff-page-head-left').forEach(el=>{el.style.left=left2000.toFixed(1)+'px';});
        m.head.querySelectorAll('.ml-staff-page-head-right').forEach(el=>{el.style.right=right2000.toFixed(1)+'px';});
      }
      if(m.foot){
        m.foot.style.transform='scale('+m.pScale+')';
      }
    });
  }
  function createStaffPageEl(canvasNode,meta,scoreWidth){
    canvasNode.className='ml-staff-canvas';
    canvasNode.dataset.staffWidth=String(scoreWidth);
    Array.from(canvasNode.children).forEach(node=>{
      if(!node.classList.contains('ml-staff-label-row'))node.classList.add('ml-staff-system');
    });
    const page=document.createElement('div');page.className='ml-staff-page';
    page._staffMeta=meta;
    const wm=document.createElement('img');
    wm.className='ml-staff-page-wm';wm.src=meta.logoUrl;wm.alt='';wm.setAttribute('aria-hidden','true');
    wm.addEventListener('error',()=>{wm.style.display='none';});
    const head=document.createElement('div');
    head.className='ml-staff-page-head';head.setAttribute('aria-hidden','true');
    const hdr=meta.hdr;
    const song=meta.song||{};
    const keyText=['1='+meta.key,song.timeSign||''].filter(Boolean).join('   ');
    if(hdr.compact){
      const cTitle=document.createElement('div');
      cTitle.className='ml-staff-page-head-left ml-staff-page-head-cont-title';
      cTitle.textContent=hdr.title||'';
      cTitle.style.cssText='left:'+SIDE_PAD+'px;top:'+hdr.metadataY+'px;font-size:28px;font-weight:700;font-family:"Noto Serif SC","Songti SC",serif;';
      head.appendChild(cTitle);
      const cRight=document.createElement('div');
      cRight.className='ml-staff-page-head-right ml-staff-page-head-page-num';
      cRight.textContent=[keyText,hdr.pageLabel].filter(Boolean).join('   ·   ');
      cRight.style.right=SIDE_PAD+'px';
      cRight.style.top=hdr.metadataY+'px';
      head.appendChild(cRight);
    }else{
      for(const line of hdr.center){
        const el=document.createElement('div');
        el.className='ml-staff-page-head-line is-'+line.kind;
        el.textContent=line.text;
        el.style.top=line.y+'px';
        head.appendChild(el);
      }
      const keyEl=document.createElement('div');
      keyEl.className='ml-staff-page-head-left ml-staff-page-head-key';
      keyEl.textContent=keyText;
      keyEl.style.left=SIDE_PAD+'px';
      keyEl.style.top=hdr.metadataY+'px';
      head.appendChild(keyEl);
      if(song.bpm){
        const bpmEl=document.createElement('div');
        bpmEl.className='ml-staff-page-head-left ml-staff-page-head-bpm';
        bpmEl.textContent='♩ = '+song.bpm;
        bpmEl.style.left=SIDE_PAD+'px';
        bpmEl.style.top=(hdr.metadataY+hdr.sideGap)+'px';
        head.appendChild(bpmEl);
      }
      hdr.authors.forEach((line,idx)=>{
        const rEl=document.createElement('div');
        rEl.className='ml-staff-page-head-right';
        rEl.textContent=line;
        rEl.style.right=SIDE_PAD+'px';
        rEl.style.top=(hdr.metadataY+idx*hdr.sideGap)+'px';
        head.appendChild(rEl);
      });
    }
    const content=document.createElement('div');content.className='ml-staff-page-content';
    const foot=document.createElement('div');
    foot.className='ml-staff-page-foot';foot.setAttribute('aria-hidden','true');
    foot.innerHTML='<div class="ml-staff-page-foot-1">YuEn 制谱｜依据原版音频及歌谱整理</div><div class="ml-staff-page-foot-2">仅供非商业使用 · 请勿转载或翻印</div>'
      +(hdr.pageLabel?'<div class="ml-staff-page-foot-pagenum">'+hdr.pageLabel+'</div>':'');
    page.appendChild(wm);page.appendChild(head);page.appendChild(content);page.appendChild(foot);
    content.appendChild(canvasNode);
    canvasNode.style.position='absolute';canvasNode.style.top='0';canvasNode.style.transformOrigin='top left';
    return page;
  }
  function buildStaffPageBar(pages){
    const bar=document.createElement('div');
    bar.className='sw-page-bar';
    const modeBtn=document.createElement('button');
    modeBtn.type='button';modeBtn.className='sw-page-bar-btn';
    const nav=document.createElement('div');nav.className='sw-page-bar-nav';
    const prevBtn=document.createElement('button');
    prevBtn.type='button';prevBtn.className='sw-page-bar-btn';prevBtn.textContent='‹';prevBtn.setAttribute('aria-label','上一页');
    const countEl=document.createElement('span');countEl.className='sw-page-bar-count';
    const nextBtn=document.createElement('button');
    nextBtn.type='button';nextBtn.className='sw-page-bar-btn';nextBtn.textContent='›';nextBtn.setAttribute('aria-label','下一页');
    let cur=0,mode='scroll';
    function sync(){
      modeBtn.textContent=mode==='flip'?'翻页视图':'连排视图';
      modeBtn.setAttribute('aria-pressed',String(mode==='flip'));
      countEl.textContent=(cur+1)+' / '+pages.length;
      prevBtn.disabled=cur<=0;nextBtn.disabled=cur>=pages.length-1;
      pages.forEach((p,i)=>{p.hidden=(mode==='flip'&&i!==cur);});
    }
    modeBtn.addEventListener('click',e=>{e.stopPropagation();mode=mode==='flip'?'scroll':'flip';sync();});
    prevBtn.addEventListener('click',e=>{e.stopPropagation();if(cur<=0)return;cur--;sync();if(mode==='scroll')pages[cur].scrollIntoView({behavior:'smooth',block:'start'});});
    nextBtn.addEventListener('click',e=>{e.stopPropagation();if(cur>=pages.length-1)return;cur++;sync();if(mode==='scroll')pages[cur].scrollIntoView({behavior:'smooth',block:'start'});});
    nav.append(prevBtn,countEl,nextBtn);
    bar.append(modeBtn,nav);
    sync();
    return bar;
  }
  function makePaper(surface,rendered,width,meta){
    ensureStaffA4Css();
    surface._staffMeta=meta;
    rendered.className='ml-staff-canvas';
    rendered.dataset.staffHeight=String(Math.ceil(rendered.getBoundingClientRect().height));
    const page=createStaffPageEl(rendered,meta,Number(rendered.dataset.staffWidth)||LAYOUT_WIDTH);
    surface.appendChild(page);
    fitPaper(surface,width);
  }

  root.CecpStaffView={create(host,{base,onError,logoSrc}){
    let token=0,disposed=false,lastSong,lastKey,lastWidth=0,frame=0;
    /* 坏小节角标默认**关**：它是修谱用的提示，不是给唱的人看的。
       宿主用 setWarnings(on) 开关，开关时不重渲染谱面，只加/删覆盖层。 */
    let warnOn=false,lastIr=null,lastSurface=null,lastJp=null;
    /* opts.chordFlat = 宿主的 preferFlat（移调面板里的 ♭/# 开关）。
       不传的话 jp-ir 会按目标调推一个默认值，但用户手动切过 ♭/# 就会与简谱对不上。 */
    let lastOpts={};
    let resolvedLogo='';
    try{resolvedLogo=logoSrc||new URL('olive-fellowship-logo.png',base||location.href).href;}catch(_){resolvedLogo='olive-fellowship-logo.png';}
    async function render(song,key,opts){
      lastSong=song;lastKey=key;lastOpts=opts||{};
      const current=++token;
      try{
        const [jp,abc,renderer]=await Promise.all([
          script(base,'jp-ir.js','CecpJpIR'),script(base,'ir-to-abc.js','CecpIrToAbc'),script(base,'abcjs-basic-min.js','ABCJS')
        ]);
        if(disposed||current!==token||!host.isConnected||host.hidden)return;
        const width=host.clientWidth;
        if(width<=0)return;
        const ir=jp.songToIR(song,{key,chordFlat:lastOpts.chordFlat});
        const isMulti=!!(ir&&ir.meta&&ir.meta.multiPart&&typeof abc.irToAbcSystems==='function');
        const layout=(lastOpts.layout==='open')?'open':'condensed';
        const sysList=isMulti?abc.irToAbcSystems(ir,{lineBreaks:'jianpu',stretchLast:0.38,layout}):null;
        const useWrap=!isMulti&&maxMeasuresPerLine(ir)>10;
        const source=isMulti?null:abc.irToAbc(ir,useWrap?{lineBreaks:'auto',stretchLast:true}:{lineBreaks:'jianpu',stretchLast:0.38});
        const hdr1=computeStaffHeaderMetrics(song,{pageIndex:0,totalPages:1});
        const availH2000=Math.max(1,2000*A4_RATIO-hdr1.headerHeight-hdr1.footerHeight);
        const contentRatio=availH2000/AVAIL_W2000;
        const hdrCont=computeStaffHeaderMetrics(song,{pageIndex:1,totalPages:2});
        const contAvailH2000=Math.max(1,2000*A4_RATIO-hdrCont.headerHeight-hdrCont.footerHeight);
        const contRatio=contAvailH2000/AVAIL_W2000;
        const surface=document.createElement('div');surface.className='ml-staff-surface';
        surface.style.cssText='display:flex;flex-direction:column;gap:14px;color:#241C17;';
        const style=getComputedStyle(host);
        const pageWidth=width-(parseFloat(style.paddingLeft)||0)-(parseFloat(style.paddingRight)||0);
        const rendered=document.createElement('div');
        rendered.style.width=LAYOUT_WIDTH+'px';
        surface.appendChild(rendered);
        host.replaceChildren(surface);
        // 跟随简谱分行并按 A4 比例扩宽版面；若有显式 pageBreak 或单页需过度拉宽缩放，则自动拆分为多张 A4。
        const renderAtWidth=w=>{
          rendered.style.width=w+'px';rendered.dataset.staffWidth=String(w);
          const optsNow={staffwidth:w,responsive:'resize',add_classes:true,
            oneSvgPerLine:true,foregroundColor:'#241C17',
            paddingtop:isMulti?4:10,paddingbottom:isMulti?4:10,paddingleft:0,paddingright:0};
          if(useWrap)optsNow.wrap={minSpacing:1,maxSpacing:2.7,preferredMeasuresPerLine:6};
          if(sysList){
            rendered.replaceChildren();
            sysList.forEach((sysAbc,sysIdx)=>{
              const slot=document.createElement('div');
              slot.className='ml-staff-sys-slot';
              slot.style.width=w+'px';
              rendered.appendChild(slot);
              renderer.renderAbc(slot,sysAbc,Object.assign({},optsNow,{paddingtop:sysIdx===0?10:4,paddingbottom:2}));
              slot.style.width=w+'px';
            });
          }else{
            renderer.renderAbc(rendered,source,optsNow);
          }
          stripAbcNativeHeader(rendered);
          clearStaffSlurLyricCollisions(rendered);
          rendered.style.width=w+'px';
          fitHeaderTexts(rendered,w);
          renderSectionLabels(rendered,ir,w,useWrap);
          let maxStaffW=0;
          if(!useWrap){
            rendered.querySelectorAll('svg .abcjs-staff').forEach(st=>{
              try{const sw=st.getBBox().width;if(sw>maxStaffW)maxStaffW=sw;}catch(_){}
            });
          }
          return {height:rendered.getBoundingClientRect().height,maxStaffW};
        };
        const AUTO_PAGE_MAX_WIDTH=1180;
        let minReadableW=LAYOUT_WIDTH;
        let m0=renderAtWidth(minReadableW);
        for(let i=0;i<3&&!useWrap&&m0.maxStaffW>minReadableW+6;i++){
          minReadableW=Math.ceil(m0.maxStaffW)+8;
          m0=renderAtWidth(minReadableW);
        }
        const units0=collectStaffUnits(rendered,ir,isMulti,useWrap);
        const hasExplicitBreak=units0.some((u,i)=>i>0&&u.pageBreak);
        let singleScoreW=minReadableW;
        let singleNeededW=minReadableW;
        if(m0.height>minReadableW*contentRatio){
          singleNeededW=useWrap
            ?Math.max(minReadableW+80,Math.ceil(minReadableW*Math.sqrt(m0.height/(minReadableW*contentRatio))*1.05))
            :(Math.ceil(m0.height/contentRatio)+12);
        }
        if(!hasExplicitBreak&&singleNeededW<=AUTO_PAGE_MAX_WIDTH){
          let scoreWidth=minReadableW;
          for(let attempt=0;attempt<8;attempt++){
            const info=attempt===0?m0:renderAtWidth(scoreWidth);
            let nextWidth=scoreWidth;
            if(!useWrap&&info.maxStaffW>scoreWidth+6)nextWidth=Math.max(nextWidth,Math.ceil(info.maxStaffW)+8);
            if(info.height>scoreWidth*contentRatio){
              nextWidth=Math.max(nextWidth,useWrap
                ?Math.max(scoreWidth+80,Math.ceil(scoreWidth*Math.sqrt(info.height/(scoreWidth*contentRatio))*1.05))
                :(Math.ceil(info.height/contentRatio)+12));
            }
            if(nextWidth<=scoreWidth)break;
            scoreWidth=nextWidth;
          }
          if(disposed||current!==token)return;
          makePaper(surface,rendered,pageWidth,{song,key,hdr:hdr1,availH2000,logoUrl:resolvedLogo});
        }else{
          // 多页模式：以舒适可读宽度为基础，若显式分页的某页略超高则适度放宽统一宽度以保持分页意图
          let pageIndices=partitionStaffUnits(units0,minReadableW*contentRatio,minReadableW*contRatio,!hasExplicitBreak);
          const maxChunkH=groups=>groups.reduce((mx,g,gi)=>{
            let sum=0;for(let k=0;k<g.length;k++)sum+=(k===0?units0[g[k]].tightH:units0[g[k]].height);
            const ratio=gi===0?contentRatio:contRatio;
            return Math.max(mx,sum/ratio);
          },minReadableW);
          let finalW=minReadableW;
          if(hasExplicitBreak){
            const expW=Math.ceil(maxChunkH(pageIndices))+12;
            if(expW>finalW&&expW<=AUTO_PAGE_MAX_WIDTH){
              finalW=expW;
              renderAtWidth(finalW);
            }else if(expW>AUTO_PAGE_MAX_WIDTH){
              const uRe=collectStaffUnits(rendered,ir,isMulti,useWrap);
              pageIndices=partitionStaffUnits(uRe,finalW*contentRatio,finalW*contRatio,true);
            }
          }else if(pageIndices.length>=3&&pageIndices[pageIndices.length-1].length<=2){
            // 若自动分页只在末页留下 1~2 行孤行，适度放宽统一宽度（不超过可读上限）以收敛少一页
            const tryW=Math.min(AUTO_PAGE_MAX_WIDTH,Math.ceil(minReadableW*1.18));
            if(tryW>minReadableW){
              renderAtWidth(tryW);
              const uTry=collectStaffUnits(rendered,ir,isMulti,useWrap);
              const pTry=partitionStaffUnits(uTry,tryW*contentRatio,tryW*contRatio,true);
              if(pTry.length<pageIndices.length){
                finalW=tryW;
                pageIndices=pTry;
              }else{
                renderAtWidth(minReadableW);
              }
            }
          }
          const finalUnits=collectStaffUnits(rendered,ir,isMulti,useWrap);
          if(pageIndices.length<=1){
            if(disposed||current!==token)return;
            makePaper(surface,rendered,pageWidth,{song,key,hdr:hdr1,availH2000,logoUrl:resolvedLogo});
          }else{
            ensureStaffA4Css();
            const totalPages=pageIndices.length;
            const builtPages=[];
            rendered.remove();
            pageIndices.forEach((idxs,pIdx)=>{
              const pCanvas=document.createElement('div');
              pCanvas.className='ml-staff-canvas';
              pCanvas.style.width=finalW+'px';
              pCanvas.dataset.staffWidth=String(finalW);
              idxs.forEach((uIdx,pos)=>{
                const u=finalUnits[uIdx];
                if(pos===0&&u.node.style&&u.node.style.marginTop)u.node.style.marginTop='';
                if(u.labelRow)pCanvas.appendChild(u.labelRow);
                pCanvas.appendChild(u.node);
              });
              const pHdr=computeStaffHeaderMetrics(song,{pageIndex:pIdx,totalPages});
              const pAvailH2000=Math.max(1,2000*A4_RATIO-pHdr.headerHeight-pHdr.footerHeight);
              const pageEl=createStaffPageEl(pCanvas,{song,key,hdr:pHdr,availH2000:pAvailH2000,logoUrl:resolvedLogo},finalW);
              surface.appendChild(pageEl);
              builtPages.push(pageEl);
            });
            // 等所有分页节点挂入 DOM 后测量精确高度（含 labelRow 与 margin）
            builtPages.forEach(pg=>{
              const cv=pg.querySelector('.ml-staff-canvas');
              cv.style.position='relative';
              cv.dataset.staffHeight=String(Math.ceil(cv.getBoundingClientRect().height));
              cv.style.position='absolute';
            });
            const navBar=buildStaffPageBar(builtPages);
            surface.insertBefore(navBar,builtPages[0]);
            surface._staffMeta={song,key,hdr:hdr1,availH2000,logoUrl:resolvedLogo};
            if(disposed||current!==token)return;
            fitPaper(surface,pageWidth);
          }
        }
        lastWidth=width;
        lastIr=ir;lastSurface=surface;lastJp=jp;
        if(warnOn)markBadMeasures(host,surface,jp,ir);
      }catch(error){if(!disposed&&current===token){onError(error);console.warn('Staff rendering failed',error);}}
    }
    const observer=new ResizeObserver(()=>{
      if(disposed||host.hidden||!lastSong||host.clientWidth<=0||host.clientWidth===lastWidth)return;
      cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
        if(!lastSurface?.isConnected)return;
        const style=getComputedStyle(host),width=host.clientWidth;
        fitPaper(lastSurface,width-(parseFloat(style.paddingLeft)||0)-(parseFloat(style.paddingRight)||0));lastWidth=width;
        host.querySelector('.ml-staff-warn-layer')?.remove();
        if(warnOn)markBadMeasures(host,lastSurface,lastJp,lastIr);
      });
    });observer.observe(host);
    function setWarnings(on){
      warnOn=!!on;
      const old=host.querySelector('.ml-staff-warn-layer');
      if(old)old.remove();
      if(warnOn&&lastIr&&lastSurface&&lastJp)markBadMeasures(host,lastSurface,lastJp,lastIr);
      return countBadMeasures(lastJp,lastIr);
    }
    /* 给宿主用来决定「有没有必要显示这个开关」 */
    function warnCount(){ return countBadMeasures(lastJp,lastIr); }
    function isMultiPart(){ return !!(lastIr&&lastIr.meta&&lastIr.meta.multiPart); }
    return {render,setWarnings,warnCount,isMultiPart,cancel(){token++;cancelAnimationFrame(frame);},destroy(){disposed=true;token++;cancelAnimationFrame(frame);observer.disconnect();}};
  }};
})(window);
