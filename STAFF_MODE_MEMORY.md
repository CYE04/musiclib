# 五线谱模式 · 工作记忆（接手先读这一份）

> **这个文件是「状态」，`STAFF_MODE_PLAN.md` 是「规格」。**
> 规格相对稳定；状态每完成一项任务就必须更新。
>
> ## 🔴 接手三步走
> 1. 读本文件的 **§1 当前状态** —— 知道走到哪了
> 2. 读 **§2 下一步做什么** —— 知道现在该干什么
> 3. 去 `STAFF_MODE_PLAN.md` 查对应章节 —— 知道怎么干
>
> ## 🔴 收尾协议（强制）
> **每完成一项任务，必须在同一个提交里更新本文件**：勾掉 §3 的 checkbox、
> 更新 §1、把新学到的东西写进 §5 踩坑记录、有决策就写进 §4。
> **没更新本文件 = 任务没完成。**

---

## 1. 当前状态

2026-12-01（追补）司琴缩谱合谱视图 + 独立钢琴伴奏轨（`group: "piano"`）：
- `shared/ir-to-abc.js`：多声部五线谱默认采用**缩谱合谱（`layout: 'condensed'`）**，同谱号合唱声部自动并轨显示（如 `{V1 (V2 V3)}` / `V1 {V2 (V3 V4)}`、`stem=up`/`stem=down` 与重复歌词防重），同时保留 `'open'` 分谱排布；若含 `group: "piano"` 独立钢琴声部（`RH`/`LH`），自动将人声收为方括号 `[...]` 并在底部生成 `{Piano}` 大谱表。
- `staff-view.js` & `musiclib.js`：五线谱工具栏新增仅在多声部歌显示的「合谱（司琴） / 分谱（声部）」切换开关（状态持久至 `cecp:musiclib:staff-layout:v1`）。
- `shared/jp-ir.js` / `shared/ir-to-musicxml.js` / `shared/choral-layout.js` / `musictool.js`：完整打通 `group: "piano"`（简谱带人声行自动隐藏、纯钢琴段落保留、五线谱与 MusicXML `<group-symbol>brace</group-symbol>` 正常渲染）。

2026-12-01 多声部 / 四声部（SATB & `1–4+` 可变行声部）五线谱与 MusicXML 全面支持（以《马利亚和圣婴》为基准验证）：
- `shared/jp-ir.js` & `musiclib-react-migration/public/jp-ir.js`：扩展 `parseSlotToken` 支持提示括号音 `0/(5)`；新增 `inferPartStaffProps()`（`T`/`B`/`T/B`/`男*` 自动推导 `clef: "bass"` 与 `octaveShift: -1`）与 `songToMultiPartIR()`（对 `parts` 行按声部生成多轨 IR，`ir.systems[]` 保留每行声部结构与领唱/合唱 `group`、统一按高音区中位数计算基准 `octaveShift`，并产生跨声部拍数对齐校验 `PART_BEAT_MISMATCH` 警告）。
- `shared/ir-to-abc.js` & `musiclib-react-migration/public/ir-to-abc.js`：重构 `renderMeasuresToAbc` 并新增 `irToAbcSystems()` 与 `buildMultiPartScoreDirective()`；按 system 独立生成 ABC `%%score` 块（支持单声部 → 双声部 → 领唱+三声部方括号动态变化），自动保留段号/齐男女领前缀 `lyricPrefix` 与男声低音谱号 `-1` 八度移位。
- `musiclib-react-migration/public/staff-view.js`：当 `ir.meta.multiPart` 为真时调用 `irToAbcSystems()` 逐 system 渲染进 `.ml-staff-sys-slot`（严格遵守 C1 `ml-staff-*` 隔离契约），复用统一宽度收敛与 A4 纸张模型。
- `shared/ir-to-musicxml.js`：抽出共享 `renderMeasureXml()`，支持 `ir.meta.multiPart` 规范化多声部轨道（自动提取 `<part-group type="start"><group-symbol>bracket</group-symbol>` 包裹合唱轨道、空拍系统补全 `<rest measure="yes"/>`、跨系统插入 `<print new-system="yes"/>` 与男声 `F4` 低音谱号）。

2026-11-26 五线谱排版、连梁与段落标记全面优化（对比 `womendeshen-zanmei` 与 `wujiazhibao`）：
- `staff-view.js` 恢复「跟随简谱分行（`lineBreaks:'jianpu'`）」+ 自适应 A4 单页宽度（仅单行 >10 小节的异常/测试谱才回落 `auto` + `wrap`），消除 `wrap` 引起的乐句断行、开头 `4/4` 拍号丢失、右缘孤立竖线 `|` 与左右对齐极差；新增标题/副标题 SVG 自适应防裁切和 `.ml-staff-label-row` 段落/跳转徽章（`Chorus` / `Bridge` / `Fine` / `To Chorus` 等，含防重叠避让）。
- `shared/ir-to-abc.js` 增加按拍分组符杠连梁（尊重 `!` 断梁、休止不连、6/8 按三八拍、纯器乐 4/4 半小节连四分八分音符）、长副标题 `T:` 均衡折行、跳过空小节时前移 `openBarline`/`volta`（不产出 `[2 |` 空小节），并将同行 `| |:` 合并为 `|:`。
- `shared/jp-ir.js` 修正格尾/格首跳房子位置（`2 ... [v1 ]v :|`、`| [v2 ]v`、`[v1 ]v 0 ...`）、行末恰好满一小节漏写 `|` 的隐式收小节（`womendeshen-zanmei` 第 29 小节自动归零），并提取 `sec.labels` 精确锚定到 `(measureNo, eventIdx, atBarEnd)`（严格模式按列宽模型反推音位、`dy<=-65` 上移归行、行首段落标记 `dy>=125` 下移归行；非严格模式按后续/末尾音位事件精确定位）；`staff-view.js` 改用对应 `.abcjs-note` / `.abcjs-rest` / `.abcjs-bar` 元素的真实横坐标定位徽章，彻底消除谱号偏移与简谱/五线谱宽度比例差异导致的段落标记错位。

2026-11-21 前倚音（`{倚音}主音` 如 `{1__}3`、`{1}3`、`{#4'_}5`、`{1__2__}3`）全链路支持：`musiclib.js`、`youth-engine.js`、`musictool.js`（含「⌒ 倚音」按钮与快捷键 `G`）统一渲染左上角缩小倚音 + 减时线 + 下方小连弧；`shared/jp-ir.js` 解析倚音前缀为 `gracePitches`（时值 0，不影响小节拍数守恒），`shared/ir-to-abc.js` 输出 ABC 倚音 `{...}`。

2026-10-31 歌词段数兼容：`shared/jp-ir.js` 的 strict/loose 转换均读取 `lyric`、`lyric2`、`lyricN`，保留中间空段的编号。修除 loose 分配环节四段上限；ABC/MusicXML 本身已有多段输出能力。五、六、十段含空缺的转换与导出回归通过；不改变 STAFF_MODE_PLAN 的阶段和其余待办。


| 项 | 值 |
|---|---|
| **当前阶段** | **Phase 0–4 全部完成 → 只剩 2 项人眼回归 + 数据修复，见 §2** |
| **上一次更新** | 2026-09-10 |
| **上一步完成了什么** | **修掉「移调后五线谱和弦不跟着变」**（用户报的 bug）；♯ 模式理论调改用实用调号；坏小节角标改为默认关 + 开关 |
| **代码改动** | 本次尚未修改功能代码；已在嵌套仓库创建 `codex/musiclib-staff-mode` 分支。当前 `public/musiclib.js` / CSS 等已有其他工作的未提交改动，必须保留；不能用 HEAD 代替本次接手基线 |
| **阻塞项** | 无 |
| **怎么看效果** | `node tools/dev-server.js` 然后开 http://localhost:8777/ |

### Phase 1 结果

```
79 首  ｜  成功出 SVG 79  ｜  崩溃 0  ｜  abcjs 警告 0
延音线 406  ｜  圆滑线 1373  ｜  跳房子括号 103
歌词    79/79 首都有  ｜  686 条歌词行（含多段词）
  strict 歌(20)  精确对位
  非 strict(59)  97.1% 精确（3340/3440 cell），45 首 ≥95%，最差 85%
  字数不符 128 处 → LYRIC_COUNT 警告，有小节线 `|` 重同步兜底
自检 48 + 44 = 92 条断言全过
  时值守恒        79/79 首
  时值可表达性    11,998/11,998 个事件
  音高回环校验    10,859 个音高逐一通过   ← 覆盖全库，比肉眼看图强
  圆滑线括号良构  79/79 首
```

⚠️ **验收项「人工比对 3 首与 scoreImg 原图」只做了 1 首**（`0062主赐福如春雨`，
逐音核对了前奏 + 第一段，与原图第二行旋律吻合）。剩下 2 首没做，
**改成了覆盖全库的音高回环校验**——把每个音的绝对音高反推回音级，
10,859 个音全部能还原成「音级 + 至多一个临时记号」。这比抽看 3 张图强，
但**不能替代**人眼看整体排版，Phase 2 前建议再抽看 2 首。

### 本次接手进度（2026-09-09，进行中）

- 用户再次明确：**每做完一项任务、或暂停/结束之前，必须更新本文件**，记录做到哪里，便于下一位接手。
- 已完成：读取状态和规格、graphify 查询接入点、检查内外仓库状态、复跑现有测试（IR 44/44、ABC 48/48，10,859 音高回环；严格对位四份副本均通过可评估用例）。
- 隔离与部署只读复核已完成：转换器在外层 shared，需 Vite 开发服务/构建逐字节提供资产；abcjs 缺 banner 引用的 LICENSE 文件，需补齐。`fitRows` 在隐藏时会清掉旧几何值，接入应增加五线谱模式提前返回，并在切回时重新排版；异步加载需检测面板已移除并清理观察器/定时器。
- 黄金图基线已完成：`tests/staff-regression/baseline/` 共 12 首，`repeat-baseline/` 全部 RGBA 字节一致且 pixelmatch（threshold:0/includeAA:true）为 0 差异；覆盖 strict / 非 strict / lyric2 / 跳房子 / 双音 / 6/8。每轮约 35 秒。
- 基线脚本拒绝覆盖非空目录；`source-snapshot/` 保存本次接手的 musiclib.js/css 及 12 首本地 JSON 与 SHA-256。注意：浏览器当前从线上取歌，后续需核对线上实载数据与本地快照是否相同，避免未来数据变化干扰回归。
- 基线复核：已查看真实输出图，已检查比较器并补齐抗锯齿严格比较；相关脚本 README 提供重跑方式。基线代理已运行 `graphify update .`。
- 正在做：子代理 `staff_integration` 实施 `canStaff`、面板、懒加载、Vite 资产复制、隔离检查及构建/浏览器回归。**此时只代表开始实施，不代表功能验收通过。**
- 已同步 PLAN 中与最新决定冲突的歌词默认值、Phase 3 和待决策段落，并补记实际导出根 / 隐藏排版守卫 / 外层转换器部署 / 在途改动哈希保护；仅文档改动。
- 尚未做：`canStaff`、staff-view.js、切换 UI、隔离契约检查、构建及切换十次像素回归。Phase 2 不得标记完成。
- 已确认的规格漂移：当前导出按钮实际传入 `lbDiv`，不是旧文档假定的 `panelInner`；新增面板仍应放在 `panelInner` 外。歌词按最新决定默认显示，PLAN 的旧“默认不显示”阶段描述已同步清理。
- 仓库：musiclib 是独立嵌套仓库，当前分支 `codex/musiclib-staff-mode`。本次接手时已有 public / dist / index.html / legacy-loader / wrangler 等改动，外层也有多处在途改动，均不可覆盖或混入本任务提交。

## 2. 下一步做什么

**Phase 0–4 的代码工作全部完成。** 剩下的只有两类：

### A. 需要人眼（自动化覆盖不到）
1. ~~歌词荧光笔的实际标记~~ **已查清并结案（2026-09-10）**：
   musiclib 里 `lyricHlCreateController` **从未被调用**，所以画笔与调色板没被创建、
   `pointerdown` 也没绑上 —— 「装饰好了却标不上」。
   试挂后功能验证全通过（标记 5 字 → 刷新后仍在 → 清空生效 → 不串进五线谱），
   **但用户看到 UI 后要求撤销**：那套自带内联样式的红笔+彩色椭圆+「清空」文字按钮，
   与 musiclib 工具条 2026-08 改成的 GoodNotes 式 24×24 线稿图标风格冲突，
   而且墨迹工具条已有荧光笔+调色板，并排像重复两套。
   **结论：musiclib 一直没挂它不是漏了，是风格不兼容。** 已撤销，并在
   `musiclib.js` 该处留了注释说明原因，防止下一个人又当 bug 修一遍。
   真要做，得先给它一套 `.sw-ico-btn` 风格的入口 —— 那是设计任务，不是接线任务。
2. **离线 PWA** —— dev 下 SW 不接管，要用 `npm run build` + `vite preview` 或线上验。
   预缓存清单已确认 abcjs **不在**里面。**这是唯一还没验的一项。**

### B. 数据修复（不阻塞代码，清单已就绪）
3. 73 个可疑小节、127 处歌词字数不符、20 个 `~` 两端不同高 —— 出处都在
   `docs/staff-audit-report.md`（847 行）里精确到 §段/行/格，`~` 还标到第几个 token。
   在 musictool 里逐条改即可。已验证这些告警指向真实问题
   （如 `shunfu` 第 12 小节缺 `2/4` 变拍标记）。

### 已作废
- ~~`xinkaomeiyijuyingxu` 行数差 1~~ —— 用户说那是元老级老版本，会重做，**不用查**。

## 3. 完整任务清单

### Phase 0 · 体检（不出 UI，破坏风险 = 0）—— ✅ 已完成 2026-09-09
- [x] `shared/jp-ir.js` — 转换器 + IR
- [x] `tools/staff-audit.js` — 全曲库体检 CLI
- [x] `tools/staff-ir.test.js` — 自检（**计划外新增**，44 条断言）
- [x] `docs/staff-audit-report.md` — 坏小节清单（生成物，468 行）
- [x] 验收：100% 音位解析、0 崩溃、0 警告、时值守恒 79/79
- [x] 更新本文件

### Phase 1 · 离线渲染验证（实现完成，原图人工对照仍有尾项）
- [x] 选定并自带 abcjs 6.4.4，版本号已写进 PLAN §12 Risk-3
- [x] `shared/ir-to-abc.js`
- [x] `tools/staff-preview.html` — 独立页面，选歌出谱
- [x] 六个硬点逐条有测试用例（PLAN §10.2）；本次复跑通过
- [x] 上次记录：79 首全部成功渲染，且默认含歌词；本次已复跑全库 ABC 生成测试
- [ ] 人工比对 3 首与 `scoreImg` 原图（上次仅完成 1 首；音高回环不能替代整体排版检查）
- [x] 更新本文件（本次修正旧 checkbox 未随状态同步的问题）

### Phase 2 · 接入 musiclib —— 三条硬验收已全过（2026-09-10）
- [x] ⚠️ 黄金图基线（12 首，`tests/staff-regression/`，含 capture/compare 工具链）
- [x] `canStaff` 总开关 —— `window.CECP_MUSICLIB_CONFIG.canStaff=false` 可整体关掉
- [x] `public/staff-view.js`
- [x] musiclib.js 的改动（实测 33 行 staff 相关）
- [x] musiclib.css 的 9 条 `ml-staff-*` 规则（已对齐站内变量体系）
- [x] **验收①：简谱 PNG 逐像素一致 12/12**（`after-css-restyle` vs `baseline`）
- [x] **验收②：切换 10 次仍一致 12/12**（`after-toggle10` vs `ctrl-openonly`）→ **Risk-7 排除**
- [x] **验收③：首屏无 abcjs 请求** —— 干净 tab 上 `ABCJS`/`CecpJpIR`/`CecpStaffView` 全 undefined
- [x] **隔离契约 7 条接进 `npm run conformance`** —— `tools/staff-conformance.js`，7/7 通过，
      并做了变异测试（注入违规 → C1/C2/C4/C5 各自变红 → 还原后恢复全绿）
- [ ] 手工回归清单（PLAN §10.3）—— 墨迹/荧光笔/投影/离线 PWA/深色模式 等未逐项过
- [x] 更新本文件

### Phase 3 · 增强
- [x] ~~歌词~~ **已在 Phase 1 完成并默认开启**（79 首全部有词）
- [x] **坏小节警告角标** —— 谱面上标出拍数对不上的小节，悬停显示实际/应有拍数
- [x] **`LYRIC_COUNT` 127 处 + `TIE_PITCH_MISMATCH` 20 处接进体检报告**（847 行）
- [x] **全屏放大已启用** —— `.ml-staff-panel` 加 `sw-lb-zoomable`，另加一条
      `.czoom-content.ml-staff-panel{width:1100px}` 修放大层里 SVG 塌陷的问题
- [ ] 更新本文件

### Phase 4 · MusicXML 导出 —— ✅ 已完成 2026-09-10
- [x] `shared/ir-to-musicxml.js` — IR → MusicXML 4.0 (score-partwise)
- [x] `tools/staff-export-musicxml.js` — 导出 CLI（产物 gitignore，随时可重生成）
- [x] `tools/staff-musicxml.test.js` — 40 条断言
- [x] 验收：79/79 XML 合法（浏览器 DOMParser 实测），2402 小节 / 12116 音符 /
      9717 歌词 / 2850 和弦 / 圆滑线与连音符对数与 IR 完全一致
- [x] 更新本文件

---

## 4. 决策日志

| 日期 | 决策 | 理由 |
|---|---|---|
| 2026-09-09 | **五线谱放在移调面板内部**，不放外层「简谱/歌词/并排」模式栏 | 用户明确指定。五线谱天然依赖调性，跟目标调选择器放一起更合理 |
| 2026-09-09 | **默认简谱**，选了才切五线谱 | 用户明确指定 |
| 2026-09-09 | 新节点挂 `panel` 下、`panelInner` **外面** | 同时满足「视觉在面板里」+「导出克隆碰不到」。见 PLAN §7.1 |
| 2026-09-09 | 渲染库选 **abcjs** | 唯一自动做换行+两端对齐的轻量选项；仓库已为简谱的对齐付出过巨大代价，不再走一遍 |
| 2026-09-09 | 架构为 **IR 中间层 + 薄适配器**，不直接 JSON→SVG | IR 可单测；后续 MusicXML / MIDI 都是薄适配器 |
| 2026-09-09 | ABC 基准时值 **`L:1/32`** 而非 `1/16` | 曲库有附点十六分音符（`3·__` 等 5 处），`1/16` 下是 1.5 个单位，非整数 |
| 2026-09-09 | 双音时值取 **下声部** | 全曲库实测：含 dual 的小节，取下声部拍数正确率 25/25 (100%)，取上声部 10/25 (40%) |
| ~~2026-09-09~~ | ~~**五线谱默认不显示歌词**~~ | **已推翻，见下一行** |
| 2026-09-09 | **歌词默认显示**，79 首全部有词 | 发现 `( )` 括号组就是「一字多音」的标记。加上这条规则后非 strict 歌精确率 63% → **97.1%**（59 首里最差 85%）。之前说「信息不存在」是错的 |
| 2026-09-09 | `w:` 行在小节线处放 `\|` 重同步 | 某小节字数对不上时，错位止步于该小节，不会传染整首歌 |
| 2026-09-09 | 歌词对位必须排在 balanceSlurs + resolveCrossBarSlurs **之后** | 它靠圆滑线结构判 melisma；排前面看到未整理的结构，实测 97.1% → 91.5% |
| 2026-09-09 | 移调**自己算音高**，不用 abcjs 的 `visualTranspose` | 有音级信息 → 等音拼写更准（G 调 `#4`→C♯，移到 A 调→D♯ 而非 E♭） |
| ~~2026-09-09~~ | ~~非 strict 歌不做启发式歌词映射~~ | **已推翻**：不是启发式，是数据里本来就有的括号标记 |

| 2026-09-09 | 行内变拍**持续到下一次变拍**（标准语义），不做「只管一小节」的猜测 | `bengpaobufangqi` 标了 2/4 又标回 4/4，证明数据本来就是这个约定。只标一次不标回的（`woanranjuzhu`）是数据缺漏，交给体检报出来 |
| 2026-09-09 | 未配对的 `])` **不算错**，未配对的 `)` 才算 | `([` 可延伸到 cell 结束；反复结构里 `[v1 ])` 与 `[v2 ])` 会成对关掉同一个 `([`。原本 4 条误报，修正后归零 |
| 2026-09-09 | 时值单位定为 **1/32 = 1**，四分音符 = 8 | 曲库有附点十六分音符，1/16 基准下是非整数 |
| 2026-09-09 | **跨小节的同音相邻弧线 → 认成延音线（tie）**，其余保持圆滑线。用户拍板 | 全曲库 450 个跨小节 `( )` 里 89% 两端同音。简谱的增时线跨不过小节线，只能用弧线表达「挂过去」。全库结果：延音线 406 / 圆滑线 1380 |
| 2026-09-09 | 该规则**必须限定跨小节**，小节内部不认 | 不限跨小节的宽版规则认出 1366 条，明显过宽；小节内部同音弧线没有证据说明是延音线 |
| 2026-09-09 | 判定由 `songToIR()` **默认执行**，不是可选后处理 | 避免调用方漏调；`{crossBarTies:false}` 只留给对照演示 |
| 2026-09-09 | abcjs 锁 **6.4.4**，自带不用 CDN | Risk-3 |
| 2026-09-10 | **丢弃「退化圆滑线」**（开收落在同一个音上） | 全库 180 条（占圆滑线 13.1%，43 首）。ABC 写成 `(G4)` 时 abcjs 找不到第二个端点，把弧画到行边缘 → 谱上一条横跨整行的长弧。用户报的 bug |
| 2026-09-10 | `~` 记号两端**必须同高**才连成延音线，并且两端都要打标记 | 原实现只在左边打 tieStart、忽略 `~2` 跨度语义，产出 20 条闭合不了的延音线 |
| 2026-09-10 | 加**兜底校验**：闭合不了的 tieStart 一律清掉 | 不论哪一步打上的，都不允许留下悬空弧 |
| ~~2026-09-10~~ | ~~`staffAssets()` 直接从 `../shared/` 供给，不产生副本~~ | **线上构建挂了，见下一行** |
| 2026-09-10 | **`public/` 存一份可部署副本并入库**，`../shared` 只在本地用来刷新它 | musiclib 是**独立仓库、独立部署**，CI 上只克隆它自己，`../shared` 不存在 → `ENOENT copyfile '/opt/buildhome/shared/jp-ir.js'`。现在：本地有 ../shared 就自动刷进 public/（不会偷偷分家），CI 上直接用入库副本。契约 C8 盯住两者一致 |
| 2026-09-10 | 按钮样式逐条对齐同面板的 `.sw-kb`（调号按钮） | 原先硬编码 `#bcc9c3`/`#294b3e`，脱离全站变量体系、不跟深色模式。谱面「纸」对齐 `.ml-score-image-page` |
| ~~2026-09-10~~ | ~~不输出硬换行，交给 abcjs 的 `wrap`~~ | **已被下一条取代** |
| 2026-09-10 | **断行跟随简谱**：按 song JSON 的 `lines[]` 输出硬换行（用户要求） | 五线谱与简谱逐行对照。实测简谱分行 **99% 落在小节线上**（跨行小节仅 24/2402），每行 3–6 小节占 92%、平均 4.3。实装后 **78/79 首行数与简谱完全一致** |
| 2026-09-10 | 用「跟随简谱」时渲染端**不能传 abcjs 的 `wrap`** | wrap 会覆盖硬换行 |
| 2026-09-10 | **版面宽下限 1100px**，再由 `responsive:'resize'` 缩放到面板 | 跟简谱的 A4 纸缩放同一思路。abcjs 在 staffwidth 低于内容自然宽时放弃两端对齐，所以下限要够宽。全库实测满行极差：700→222px、880→108px、**1100→6px**、1400→2px |
| 2026-09-10 | **`sw-lb-zoomable` 从「禁用类名」改为「显式启用」** | 窄屏上版面 1100px 缩到 ~390px（0.35 倍），不给放大看不清。放大器是文档级监听 + innerHTML 克隆，SVG 克隆没问题。契约 C1 里加了 ALLOWED 白名单 |
| 2026-09-10 | MusicXML 的 `divisions` 取 **120**（每四分） | IR 单位是 1/32，1 单位 = 15 divisions。取 120 是为了让连音符折算保持整数：三连音 ×2/3 → 八分 60→40、四分 120→80；取 8 的话会除不尽 |
| 2026-09-10 | 和弦符号沿用 musiclib 的 `isChordLikeToken` 判定 | 不加的话 `"To Chorus"` 被拆成 To/Chorus，而 Chorus 以 C 开头就被当成和弦。加上后误判的 48 个自由文本被排除 |
| 2026-09-10 | MusicXML 产物 gitignore | 3.5MB / 79 个文件，`node tools/staff-export-musicxml.js` 随时重生成 |
| 2026-09-11 | **五线谱和弦必须跟着移调**，且与简谱**逐字一致** | 用户报的 bug：音符移了（G→A 首音 B4→C#5）、和弦一直停在原调 `Cmaj7 D Em`。jp-ir 里放一份**逐字照抄** musiclib `trChordToken` 一族的移调函数；测试 B8 从 musiclib.js 抽出原函数，对全曲库每个和弦 × 12 移调量 × ♭/# 逐一比对 |
| 2026-09-11 | 宿主必须把 **`preferFlat`**（移调面板的 ♭/# 开关）传给转换器 | 和弦写成 A# 还是 Bb 取决于用户当时的开关，jp-ir 自己推不出来。不传的话用户切 ♭/# 后两边分家 |
| 2026-09-11 | ♯ 模式下的理论调 **D#/G#/A# → 五线谱用 Eb/Ab/Bb 调号** | 这三个大调要 9/8/10 个升号，满篇重升号（A# 调 3 级 = C##），实测全曲 120 个临时记号。打谱惯例一律写成实用调。**只影响调号与音符拼写，和弦仍按用户的 ♯ 写法**，保持与简谱一致 |
| 2026-09-10 | **坏小节角标默认关**，五线谱模式下有坏小节才出「校对 N」开关 | 用户看到满屏感叹号后要求的。它是修谱用的提示，不该干扰正常看谱。没坏小节的歌连按钮都不出现——免得一个永远点不出东西的按钮占位置 |
| 2026-09-10 | 坏小节角标用 `abcjs-mm<N>` 定位，做成 absolute 覆盖层 | 不改 SVG、不参与 abcjs 布局。放大层里隐藏——坐标是按未放大布局算的 |
| 2026-09-10 | `~` 两端「部分同高」（双音里只有一个声部相同）**不做部分延音线** | 全库只有 2 处（都在 jingweidexin）。ABC 支持 `[C-E]` 这种写法，但为 2 处引入不划算，已在报告里标为已知限制 |
| 2026-09-10 | 隔离契约做成 `tools/staff-conformance.js` 并挂进 `npm run conformance` | 7 条静态可查的直接跑；3 条需浏览器的（导出像素、切换 10 次、懒加载）由 tests/staff-regression 覆盖，脚本末尾会提示 |
| 2026-09-10 | `%%stretchlast 0.38` | 对齐简谱 justify-rows 的「自然宽 < 0.62×最大宽 不拉伸」约定（1-0.62=0.38）。abcjs 的语义是「空白比例小于 N 才拉」 |
| 2026-11-26 | `staff-view.js` 恢复 `lineBreaks:'jianpu'`，仅单行 >10 小节时回落 `auto` + `wrap` | `wrap` + `oneSvgPerLine` 强行按像素截断会把前奏/主歌/副歌切乱，还吞掉开头 `4/4` 拍号、在行尾留下孤立竖线；跟随简谱分行后 79 首全库右缘极差 ≤ 6px |
| 2026-11-26 | `ir-to-abc.js` 按拍分组连梁 + `T:` 折行 + `\| \|:` 合并为 `\|:` | 之前每个音后加空格打断全部符杠、长副标题被左右裁切、`\| \|:` 会额外画出双竖线并把 `abcjs-mm` 序号错位 1 |
| 2026-11-26 | `jp-ir.js` 格尾/格首跳房子重排、行末满小节隐式收线、提取 `sec.labels` | 修复 `womendeshen-zanmei` 漏线 8/4 大长小节和空 `[2 \|`、`wujiazhibao` 缺失 `[2` 括号，并在五线谱系统上方对齐渲染段落/跳转徽章 |
| 2026-12-01 | 多声部五线谱采用「**逐行 `irToAbcSystems` 独立渲染进 `.ml-staff-sys-slot`**」，而非单调内动态改 `%%score` | 实测 abcjs 6.4.4 不支持在同一调内行间切换 `%%score` 声部数量（1→2→3→4 轨会错乱），拆成按简谱 `lines[]` 对齐的独立 system SVG 既无 0 警告，又能与领唱/合唱括号逐行对应 |
| 2026-12-01 | 男声部（`T` / `B` / `T/B` / `男*`）默认推导 **`clef: "bass"` + `octaveShift: -1`** | 按高音部中位数算出的全局 `octaveShift` 仅适配高音谱表；男声实际演唱比记谱低八度，在低音谱号基础上额外 `-1` 八度才能自然落在 F 谱号五线范围内（如 Bb 调 `T/B` 的 `1` 落在 Bb2） |
| 2026-12-01 | 多声部五线谱默认 **司琴合谱（`SA+TB` 大谱表，`合谱（司琴）` / `分谱（声部）` 可切换）**，且支持独立 `group: "piano"` | 乐手/司琴平时习惯高音 SA + 低音 TB 同看直接弹奏，分谱用于单独核对单声部；有独立钢琴伴奏时，人声在上方用 `[...]`、钢琴在下方用 `{...}` 且人声简谱自动隐藏钢琴轨，一份 JSON 数据兼顾所有人需求 |

### 还没定的
1. ~~跨小节 `( )` 截断还是丢弃？~~ **已作废——问题本身问错了**。ABC 原生支持圆滑线跨小节，
   不存在「截断」的必要。真正的答案是按内容判定成延音线，见上表 2026-09-09 那三条。
2. MusicXML 导出（Phase 4）要不要做？

---

## 5. 踩坑记录（调研中真实踩到的，别再踩一遍）

1. **`!` 是断梁记号，0 拍。** 第一版体检脚本把它当音符，拍数正确率从 95.3% 掉到 81.7%，
   还伪造出一堆「5拍小节」。任何数拍子的代码都要先排除 `!`。

2. **`sp` 是 0 拍的纯排版占位符。** 全曲库 5129 个，占 token 大头。数拍子、转五线谱都要丢弃。

3. **弱起（anacrusis）会被误判成错误。** `0061gechangyehehuadedaciai` 曾被判 63% 不合格，
   实查是标准弱起写法（1 拍起拍 + 3 拍句尾 = 一整小节）。判定坏小节前必须先做「相邻小节配对」检查。

4. **`@TS`（cell 级变拍）不是结构 token。** `SA.isDualAtom('@TS')` 返回 `true`，
   体检脚本若靠 `!isDualAtom` 判断结构 token 会漏掉它，产生 5 个假的「解析失败」。

5. **附点十六分音符真实存在**（`3·__` `5·__` `2·__` `1·__`，共 5 处）。别假设最短是十六分。

6. **音位是 `splitSlots(n)` 的产物，不是 `n.split(/\s+/)`。** 双音 `X / Y` 要先合成一个音位。
   权威实现在 `shared/strict-align.js`，**四处逐字节同步（三份 renderNStr + 它自己），只读不改**。

7. **`musiclib-react-migration/` 是嵌套的独立 git 仓库。** 在这里的改动**不会**出现在外层
   `cecp` 仓库的 `git status` 里。提交时注意在哪个仓库里操作。

8. **`public/musiclib.js` 是源，`dist/musiclib.js` 是构建产物**（md5 相同）。改要改 `public/`。

9. **全局 reset `#music-library *{min-width:0}` 会压扁东西。** `.p-chord` 已经踩过
   （见 musiclib.js L1395 / L6789 的注释）。给 abcjs 容器显式写 `min-width:auto`。

10. **`])` 可以合法地不配对。** 别用「栈空就报错」的写法。`([` 在 cell 内没有 `])`
    时会延伸到 cell 结束；反复结构里 `[v1 ])` 和 `[v2 ])` 会成对关掉同一个 `([`。
    只有未配对的 `)` 才是真的不平衡。

11. **`strict-align.js` 没有导出 `isBarNavTok`。** jp-ir 里照抄了同一套 BARS/NAVS 表
    （**不改原文件**）。若原文件那套表变了，jp-ir 的 `splitBarNav` 要跟着改。

12. **时值守恒是最好用的不变量。** 「转换前所有音位的名义时值之和 == 转换后所有事件
    units 之和」，一条断言就能证明增时线合并没丢没重。已固化在 `tools/staff-ir.test.js`。

13. **ABC 的 `-`（延音线）必须紧跟音符，写在收圆滑线 `)` 之前。**
    `d4)-` 会被 abcjs 当成 "Unknown character ignored" 静默丢弃 —— 谱面上延音线就没了，
    但**不报错**。同理延长记号 `H` 是**前缀**装饰（`HE8`，不是 `E8H`）。

14. **ABC 的跳房子 `[` 只接受数字**（`[1` `[2` `[1,2` `[1-3`）。
    曲库里有 `[v:从前奏接Bridge]` `[v:最后一遍]` 这种任意文字标签，直接写成 `[文字`
    会被当成**和弦括号**解析，炸出一串 Unknown character。文字标签改走文本标注 `"^文字"`。

15. **跳房子括号只画在区间的第一个小节。** 给区间内每个小节都挂标签，
    渲染出来是一串连续的 `[1 [1 [1`（lianmindeai 上肉眼可见）。

16. **圆滑线括号必须「良构」，不只是「数量配平」。** 收弧可能被挂到比开弧更早的
    音符上（开弧在 pending 状态等下一个音，收弧却回头挂到上一小节末音），
    净值是 0 但中途深度为负。配平要**按事件顺序走栈**，不能只数总数。

17. **和弦名里会混进 `{sp}` 和 `ㅤ`。** 不洗掉会渲染成 `Dm7{sp}`、`{sp}{sp}{sp}G`。
    `chord` 和 `lyric` 两个字段都可能有。

18. **非 strict 歌的和弦不能像歌词那样放弃。** 实测非 strict 的有和弦 cell 里
    97.4% 只有一个和弦，按「本 cell 的发声音位上均匀铺开」处理即可（单和弦落第一个音，
    准确）。和弦错一格还能弹，歌词错一格就读不通 —— 这是两者区别对待的理由。

19. **abcjs 的 UMD 在 node 里 `require()` 出来是空对象。** 渲染验收只能在浏览器里做
    （`tools/staff-preview.html` + 驱动脚本）；node 侧的测试只断言生成的 ABC 文本。

20. **沙箱挡 `python3 -m http.server`**（`os.getcwd()` Operation not permitted）。
    预览用 `tools/dev-server.js`（node，30 行）。

21. **简谱的 `( )` 括号组 = 一字多音（melisma）的标记。** 这是本项目最重要的一次
    认知修正：我曾断言「一字多音在非 strict 数据里没有标记、信息不存在」，
    **错了**。加上这条规则后非 strict 歌的歌词精确率 63% → 97.1%。
    教训：说「信息不存在」之前，先把所有已有符号的语义都想一遍。

22. **管线里的步骤有顺序依赖，而且不报错、只是变差。**
    歌词对位靠圆滑线结构判 melisma，必须排在「圆滑线配平 + 延音线判定」之后。
    排前面不会崩、不会警告，只是精确率从 97.1% 悄悄掉到 91.5%。
    **加新步骤时先问：它依赖哪一步的产物？**

23. **`w:` 行在小节线放 `|` 能重同步。** ABC 的歌词行支持这个，某小节字数对不上时
    错位止步于该小节。这是廉价且高价值的兜底。

24. **测括号配平时别把歌词行算进去。** 中文歌词里有 `（）`，会造成假阳性
    （womendeshen-zanmei 误报过）。

25. **退化圆滑线会画出横跨整行的长弧。** 简谱里 `( 5 sp )` / `( 5 - )` 这种括号组，
    在 sp 丢弃、增时线并入之后只剩**一个**事件，ABC 写出来是 `(G4)`。
    abcjs 找不到第二个端点，就把弧一路画到行边缘（SVG class 同时含
    `abcjs-start-edge` 和 `abcjs-end-edge`）。全库 180 条。**任何弧线都要检查
    两个端点是不是落在不同的音上。**

26. **诊断这类问题用「二分实验」比读代码快。** 当时逐个变量试：
    关歌词→不变、每行 8 小节→减半、不换行→归零、删所有括号→归零、删所有 tie→不变。
    一轮就锁定「圆滑线 × 换行」，再往下就找到了 `(G4)`。

27. **`grep -c` 数的是行数不是出现次数。** 我用它比对 CSS 变量，因为改后的文件把多条
    声明并到一行，得出「变量被大量删除」的**错误结论**。要数出现次数用 `grep -o | wc -l`。

28. **看 diff 规模前先分清是谁的改动。** `musiclib.js` 1686 行变更里只有 40 行是五线谱，
    CSS 里只有 4 条 `ml-staff-*` 规则，其余全是别的在途工作。
    先 `grep -ci` 过滤再下结论。

29. **改配置文件要追加，不要 `cat >` 覆盖。** 我用 `cat >` 写 `.claude/launch.json`，
    把用户原有的 5 个服务配置（projection / musiclib-react / hbw-verse-image 等）
    全删了，事后才发现。**动别人的配置一律先读后改。**

30. **abcjs 有「最小宽度」，低于它就不再两端对齐。** `staffwidth` 给得比内容自然宽小时，
    abcjs 直接按自然宽排，各行长短不一（实测 600px 以下输出完全一样）。
    所以**不要硬编码每行几小节** —— 交给 abcjs 的 `wrap` 选项按宽度自己断行。

31. **版面宽度不要跟着面板走。** 手机面板约 400–490px，密集的歌一行只塞得下 2 小节，
    谱子散、行数翻倍。正确做法是取一个足够宽的版面下限（跟随简谱分行时需要 1100px），
    再靠 `responsive:'resize'` 整体缩放 —— 跟简谱那边的 A4 纸缩放是同一套思路。
    代价是窄屏上音符偏小（386px 面板 → 0.35 缩放），后续可以给 `.ml-staff-panel`
    加 `.sw-lb-zoomable` 类白拿全屏放大。

31b. **简谱的分行结构可以直接复用。** IR 里每个事件都带 `src.li`（来自 JSON 第几行），
    给小节标注 `srcLine` 后，来源行一变就断一次。实测简谱分行 99% 落在小节线上，
    所以这条几乎零损耗。**别自己发明断行策略 —— 编者已经排好了。**

31c. **数 ABC 的乐谱行数别用 `!/^[A-Za-z]/`。** 乐谱行可以以音名字母开头（`C8 D8 ...`），
    会被误过滤掉。要用 `!/^[A-Za-z]:/`（排除的是 `X:` `T:` `w:` 这类头部字段）。
    我因此一度得出「行数只有 53% 一致」的错误结论，实际是 99%。

32. **abcjs 的 `%%stretchlast N` 语义是「空白比例小于 N 才拉」**，N 是**最多允许拉多少**，
    不是「至少要满到 N 才拉」。实测 0.5 不拉、0.75 拉。

33. **多段歌词错位往往是版面太窄的副作用，不是歌词本身的问题。**
    一行只有 2 小节时第二三段词会挤到和弦行上去；把版面放宽到 3–4 小节/行就正常了。
    别急着去改歌词逻辑。

35. **做回归比对必须有「对照组」。** 切换 10 次后的简谱导出与基线差了 40 万像素，
    看着像 Risk-7 爆了。加一组「只开关一次移调面板、不碰五线谱按钮」的对照后发现
    **差异逐张完全相同** —— 根因是「展开移调面板会触发 fitRows 重排」这个既有行为，
    与五线谱无关。正确的对照是「切换 10 次」vs「只开面板」，结果 12/12 逐像素相同。
    **没有对照组的回归测试会把既有行为误报成新 bug。**

37. **检查脚本必须做变异测试。** 「注入违规 → 确认变红 → 还原 → 确认恢复全绿」，
    不然一条永远不会失败的检查等于没写。实测 C1 差点就是这样：
    第一版直接全文搜 `jp-`，把 `staff-view.js` 里的**脚本文件名** `'jp-ir.js'` 当成
    类名误报了。改成只提取 `className=` / `classList.add` / `class="..."` 里的字符串才对。

38. **abcjs 的 `responsive:'resize'` 产出的是「百分比 padding 撑高」的包裹层**
    （`width:100%; padding-bottom:113.9%`）。克隆到一个 `position:absolute; width:auto`
    的容器里，宽度会收缩到几十 px，整个 SVG 就塌了。全屏放大层就是这种容器 ——
    得给它钉死一个宽度。

40. **体检报告要带「原文」才有用。** 只给「§0/行4/格0」这种坐标，人还得回去翻。
    报告里直接附上该 cell 的 `n` 串和歌词，`~` 这类还标到第几个 token 并用 ⟪⟫ 圈出，
    才能直接拿去 musictool 里改。

41. **角标验证要拿真实数据反证。** `shunfu` 第 12 小节被标「2 拍/应有 4 拍」，
    去看印刷原图发现那里确实有个 `2/4` 变拍，而 JSON 里**没有任何行内变拍标记** ——
    角标指出的是真实的转写缺漏。**能被外部证据印证的告警才算可信。**

43. **「不产生副本」的方案要先问：部署环境有没有那个目录。**
    `staffAssets()` 从 `../shared/` 直供转换器，本地成立（musiclib 在 Cecp 仓库里面），
    但 musiclib 是**独立仓库、独立部署**，CI 上只克隆它自己 —— `../shared` 根本不存在，
    线上构建直接 ENOENT 挂掉。我上次还夸这个设计「比原方案好」，**漏看了部署拓扑**。
    正解：public/ 存可部署副本并入库，本地用权威版自动刷新它，再加一条契约盯住一致性。

44. **验证跨环境的构建，要真的换个环境跑。** 把项目 rsync 到一个没有 `../shared`
    的临时目录再 `npm run build`，几秒钟就能复现 CI 的失败/成功。
    在原地改条件判断「看起来对」是不够的。

46. **MusicXML 的 `<type>` 写的是「基础时值」，附点另用 `<dot/>`。**
    附点二分的总时值是 24 个 IR 单位，但 type 要写 `half`（24 ÷ 1.5 = 16）。
    直接拿总时值查表会写成 `<type>quarter</type><dot/>`，与 `<duration>` 对不上，
    打谱软件会显示成错误的音符。

47. **校验脚本自己的参照表也会写错。** 我第一版校验表把 `quarter` 写成 2 个四分音符，
    结果 12116 个 note **全部**报错。全错往往是校验器错了，不是被校验对象错了 ——
    **全绿和全红都要先怀疑自己。**

49. **「某个模块存在但没被调用」不一定是 bug，可能是有意不用。**
    musiclib 里 `lyricHlCreateController` 从没被调用，我判断成「漏挂」就补上了，
    结果那套 UI 与工具条风格冲突，用户一眼就说「不要加这些」。
    **补一个从没存在过的调用之前，先想想它为什么一直不存在** ——
    尤其当宿主的 UI 后来重做过（这里是 2026-08 改成线稿图标条）。
    已在原处留注释说明，避免下一个人再当 bug 修一遍。

51. **诊断类的可视化默认要关。** 坏小节角标一上来就全开，39/79 首歌上冒出 73 个感叹号，
    用户第一反应是「为什么有感叹号」。这类东西的正确形态是：默认关、需要时开、
    没问题的对象连开关都不显示。**给开发者看的信息不要默认摆在用户面前。**

53. **移调要同时移「音」和「和弦」，两条路径各自都得验。** 我只让 jp-ir 按目标调算
    音高，和弦直接拿 JSON 原文 —— 音符对了、和弦停在原调，自己的测试全绿却没抓到，
    因为**没有一条测试在非原调下检查和弦**。现在 B9 固定检查 G/A/Bb 三个调的和弦。

54. **跟宿主「逐字一致」的最好办法是拿宿主的原函数来比。** 不要凭理解重写一套再对着
    几个例子看像不像。B8 用正则从 musiclib.js 抽出 trChordToken 一族，`new Function`
    跑起来当参照，对全曲库做笛卡尔积比对 —— 这跟 strict-align.conformance.js 的思路一样。

55. **abcjs 会把和弦里的 `#` 排成 `♯`。** 简谱写 `F#m`、五线谱显示 `F♯m`，是同一个和弦，
    只是打谱字形。比对时要先把 `♯/♭` 换回 `#/b`，否则会误报不一致。

56. **`fitRows()` 只在 `panel.classList.contains('open')` 时才跑**，而且只认 `lbDiv`。
    五线谱模式下 panel 是 open、lbDiv 却被隐藏 → 会量到 0 并可能残留垃圾几何值。
    这是本方案**唯一一处真实耦合**，见 PLAN §7.3 第 1 条。

57. **`abcjs` 的 `wrap` + `oneSvgPerLine: true` 副作用**：会吞掉首行拍号 `4/4`，且在跳房子换行处把孤立竖线画到前一行右缘外。非超长单行（≤10 小节/行）必须走 `lineBreaks:'jianpu'` 且不传 `wrap`。

58. **格尾 `[v1 ]v` 与格首 `[v1 ]v` 的写法差异**：简谱单元格里 `[v2` 常写在格尾甚至 `|` 之后（如 `womendeshen-zanmei` 与 `wujiazhibao`），而 `[v1 ]v` 也会连写在格首；IR 转换时需按所在小节/单元格提起或推迟 `]v`，并在 `ir-to-abc` 跳过空小节时将 `openBarline`/`volta` 顺延到下一实音小节。

59. **`.abcjs-mm<N>` 不能直接等同 `measure.no - 1`**：`abcjs` 对 `| |:` 等双线会产生仅含 barline 的 1 元素小节号，导致后续小节序号整体偏移；`staff-view.js` 映射 `srcLine` 应优先按「渲染行顺序 1 对 1 对应」，映射 `measureNo` 应仅统计含 `.abcjs-note`/`.abcjs-rest` 的小节。

60. **严格模式 `seg.label` 的定位不能直接用 `dx / 746 * staffW`**：简谱每行自然宽只有 ~450–740px，五线谱左缘还包含 ~65px 的谱号与调号；直接按线性比例算会把徽章整段往左拉偏 60–170px。正解是在 `jp-ir.js` 里按严格列宽模型反推出对应的 `(measureNo, eventIdx, atBarEnd)`，在 `staff-view.js` 中直接对齐到对应 SVG `.abcjs-note`/`.abcjs-rest`/`.abcjs-bar` 的真实位置；非严格模式同理记录精确的 `eventIdx`（不再只挂到小节首）。此外，大多数正 `dy`（`Fine`/`D.C.`）是向下拖到当前行底部，但行首（`dx < 60`）的大正 `dy >= 125` 段落标记（如 `lianmindeai` `Pre-Chorus`）对应下一行。

---

## 6. 已改动的文件

| 文件 | 状态 | 阶段 | 说明 |
|---|---|---|---|
| `musiclib-react-migration/STAFF_MODE_PLAN.md` | 新增 | — | 规格文档 |
| `musiclib-react-migration/STAFF_MODE_MEMORY.md` | 新增 | — | 本文件 |
| `CLAUDE.md`（外层） | 加 3 行指针 | — | 让下一个人/agent 找得到这两份文档 |
| `shared/jp-ir.js` | 新增 | P0 | 简谱 JSON → IR，纯函数只读 |
| `tools/staff-audit.js` | 新增 | P0 | 全曲库体检 CLI |
| `tools/staff-ir.test.js` | 新增 | P0 | 44 条断言 + 全曲库不变量 |
| `docs/staff-audit-report.md` | 新增（生成物） | P0 | 体检报告，别手改，重跑脚本 |
| `shared/ir-to-abc.js` | 新增 | P1 | IR → ABC 文本 |
| `musiclib-react-migration/public/abcjs-basic-min.js` | 新增（自带库） | P1 | abcjs 6.4.4，483 KB |
| `tools/staff-preview.html` | 新增 | P1 | 离线预览 + 延音线对照演示 |
| `tools/staff-abc.test.js` | 新增 | P1 | 48 条断言 + 全库音高回环校验 |
| `tools/staff-conformance.js` | **新增** | P2 | 隔离契约 **8 条**，已挂进 `npm run conformance` |
| `shared/ir-to-musicxml.js` | **新增** | P4 | IR → MusicXML 4.0 |
| `tools/staff-export-musicxml.js` | **新增** | P4 | 导出 CLI |
| `tools/staff-musicxml.test.js` | **新增** | P4 | 40 条断言 |
| `musiclib-react-migration/package.json` | 改 2 行 | P2 | conformance 追加 staff 检查；新增 `npm run test:staff` |
| `tools/dev-server.js` | 新增 | P1 | 预览用静态服务（30 行 node） |
| `tools/songs-manifest.json` | 新增（生成物） | P1 | 预览页的选歌列表 |
| `tests/staff-regression/capture.cjs` | 加 2 个可选 env 开关 | P2 | `STAFF_TOGGLE_CYCLES` / `STAFF_OPEN_ONLY`，不设时行为与原版一致 |
| `.claude/launch.json` | **追加一项** | P1 | 新增 `cecp-staff-preview`（8777）。⚠️ 我曾误用 `cat >` 覆盖、删掉了原有 5 项，已按 HEAD 恢复 |
| `musiclib-react-migration/public/staff-view.js` | 新增 + 改 | P2 | 面板管理 + 懒加载（codex）；我加了版面宽下限 880 与 `wrap` 选项 |
| `musiclib-react-migration/public/musiclib.js` | **改 40 行** | P2 | 切换条 / canStaff / 懒加载钩子（另有 1646 行是别的在途工作） |
| `musiclib-react-migration/public/musiclib.css` | **加 4 条规则** | P2 | `ml-staff-bar/button/panel/surface`（其余是别的在途工作） |
| `musiclib-react-migration/vite.config.js` | 加 staffAssets 插件 | P2 | 从 `../shared/` 直供转换器，无副本 |

**尚未改动**（Phase 2 才会碰第一个）：
`musiclib-react-migration/public/musiclib.js`、`musiclib.css`、`shared/strict-align.js`
及其他 `shared/*`、`songs/*`、`youth-engine.js`、`musictool/musictool.js`、
`cecp-intercom/*`、`cecp-projection/*`

> ℹ️ 外层仓库里 `shared/justify-rows.js` 有改动、`songs/` 有两个未跟踪文件，
> 那是**本工作开始前就存在的**（`strict-align-arcs` 分支的在途工作），与五线谱无关。

## 7. 怎么验证「现在的状态是干净的」

```bash
cd "/Users/yuen/Documents/教会工作/cecp"

# ① 两套自检必须全过（44 + 48 = 92 条断言）
node tools/staff-ir.test.js
node tools/staff-abc.test.js

# ② 体检可重跑，数字应与 §1 一致
node tools/staff-audit.js

# ③ 关键文件零改动（下面这条应当无输出）
git status --short shared/strict-align.js songs/*.json musiclib-react-migration/public/

# ④ 本工作只应新增这些（注意 shared/justify-rows.js 的改动是工作开始前就有的）
git status --short | grep -E "jp-ir|tools/|docs/"

# ⑤ 现有一致性检查（本项目自带）
cd musiclib-react-migration && npm run conformance
```

渲染验收（abcjs 在 node 里用不了，只能在浏览器里跑）：

```bash
node tools/dev-server.js    # 然后开 http://localhost:8777/
```

---

*本文件由每一位接手者维护。改动本文件时，同步检查 `STAFF_MODE_PLAN.md` 是否也需要更新
（规格变了才动 PLAN；只是进度变了只动本文件）。*
