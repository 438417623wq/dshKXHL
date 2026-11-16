/**
 * 面板样式。
 *
 * ## 只用主题变量
 *
 * 所有颜色都从 DSH 的 `--dsw-alias-*` 取，面板里不写死任何色值 —— 用户切明暗
 * 主题时这里是跟着走的，不会留下一块「外来」区域。为了少写几十遍长变量名，
 * 在 `.dshrl-root` 上做了局部别名（`--dshrl-ink-*` 等），作用域不外泄。
 *
 * ## 注入方式
 *
 * 与官方插件一致：`document.head` 里插一个 `<style>`，随 effect 卸载移除。
 * 用 id 去重，避免 HMR 重载后堆出多份。
 */

const STYLE_ID = 'dsh-remote-link-styles'

const CSS = `
.dshrl-root {
  --dshrl-ink-1: var(--dsw-alias-label-primary, #e8e8ea);
  --dshrl-ink-2: var(--dsw-alias-label-secondary, #b9b9c0);
  --dshrl-ink-3: var(--dsw-alias-label-tertiary, #8b8b93);
  /* 描边：宿主给的 border-l2 在浅色下是 10% 黑，够用；border-secondary 有的主题
     根本没定义（实测为 undefined），所以第二档自己用「文字色 + 透明度」推导，
     明暗两套主题都成立。 */
  --dshrl-line: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 12%, transparent));
  --dshrl-line-2: color-mix(in srgb, var(--dsw-alias-label-primary, #e8e8ea) 18%, transparent);
  --dshrl-bg-1: var(--dsw-alias-bg-layer-1, #17171a);
  --dshrl-bg-2: var(--dsw-alias-bg-layer-2, #202024);
  --dshrl-bg-3: var(--dsw-alias-bg-layer-3, #2a2a30);
  /* 实测：DSH 的三层 bg 在浅色主题下全是 #fff —— 卡片放上去会和页面糊成一片。
     所以「面板面」与「内嵌槽」都自己按文字色掺一点底色，靠明度差分层。 */
  --dshrl-surface: color-mix(in srgb, var(--dsw-alias-label-primary, #e8e8ea) 2.6%, var(--dshrl-bg-2));
  --dshrl-inset: color-mix(in srgb, var(--dsw-alias-label-primary, #e8e8ea) 4.5%, var(--dshrl-bg-1));
  /* 品牌色在这套皮肤里是近黑（#0f1115），当强调色用会「点亮等于变黑」。
     强调统一走 link 色（浅色主题实测 #4176e6），品牌色只留给主按钮，跟宿主一致。 */
  --dshrl-accent: var(--dsw-alias-link, #4176e6);
  --dshrl-brand: var(--dsw-alias-brand-primary, #4d6bfe);
  --dshrl-ok: var(--dsw-alias-state-success-primary, #37c26a);
  --dshrl-err: var(--dsw-alias-state-error-primary, #e5484d);
  --dshrl-warn: var(--dsw-alias-state-warn-primary, #e0a13a);
  --dshrl-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  height: 100%;
  overflow: auto;
  padding: 20px 22px 48px;
  box-sizing: border-box;
  color: var(--dshrl-ink-1);
  font-size: 13.5px;
  line-height: 1.55;
}

/* ── 页头 ─────────────────────────────────────────────────────────────── */

.dshrl-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 14px;
}
.dshrl-head-main { flex: 1; min-width: 0; }
.dshrl-title {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: .2px;
}
.dshrl-sub {
  margin: 4px 0 0;
  color: var(--dshrl-ink-3);
  font-size: 12.5px;
}
.dshrl-head-pills { display: flex; gap: 8px; flex: none; flex-wrap: wrap; justify-content: flex-end; }

.dshrl-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: none;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--dshrl-line);
  background: var(--dshrl-surface);
  font-size: 12.5px;
  white-space: nowrap;
}
.dshrl-pill.is-accent {
  border-color: color-mix(in srgb, var(--dshrl-accent) 40%, transparent);
  background: color-mix(in srgb, var(--dshrl-accent) 10%, transparent);
  color: color-mix(in srgb, var(--dshrl-accent) 82%, var(--dshrl-ink-1));
}
.dshrl-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: var(--dshrl-ink-3);
  flex: none;
}
.dshrl-dot.is-on {
  background: var(--dshrl-ok);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dshrl-ok) 18%, transparent);
  animation: dshrl-pulse 2.4s ease-in-out infinite;
}
.dshrl-dot.is-err { background: var(--dshrl-err); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dshrl-err) 16%, transparent); }
.dshrl-dot.is-warn { background: var(--dshrl-warn); }
@keyframes dshrl-pulse {
  0%, 100% { opacity: 1 }
  50% { opacity: .42 }
}

/* ── 卡片 ─────────────────────────────────────────────────────────────── */

.dshrl-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.dshrl-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  /* 两张入口卡内容长度不同（公网那张多一个开关），拉伸成一等高，
     否则右边比左边长一截、看着像没对齐。 */
  align-items: stretch;
  margin-top: 14px;
}
@media (max-width: 960px) {
  .dshrl-grid, .dshrl-grid-2 { grid-template-columns: minmax(0, 1fr); }
}
.dshrl-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.dshrl-card {
  position: relative;
  border: 1px solid var(--dshrl-line);
  border-radius: 14px;
  background: var(--dshrl-surface);
  padding: 15px 16px 14px;
  min-width: 0;
  animation: dshrl-rise .22s ease-out both;
}
@keyframes dshrl-rise {
  from { opacity: 0; transform: translateY(4px) }
  to { opacity: 1; transform: none }
}
.dshrl-card.is-hero {
  padding: 17px 18px 15px;
  background:
    radial-gradient(120% 150% at 0% 0%, color-mix(in srgb, var(--dshrl-accent) 8%, transparent), transparent 60%),
    var(--dshrl-surface);
}
.dshrl-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 11px;
  min-width: 0;
}
.dshrl-card-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dshrl-ink-2);
  letter-spacing: .4px;
  flex: none;
}
.dshrl-card-hint {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--dshrl-ink-3);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── 总览 ─────────────────────────────────────────────────────────────── */

.dshrl-hero-head { display: flex; align-items: flex-start; gap: 14px; flex-wrap: wrap; }
.dshrl-hero-text { flex: 1; min-width: 190px; }
.dshrl-hero-title { font-size: 17px; font-weight: 600; letter-spacing: .2px; }
.dshrl-hero-desc {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--dshrl-ink-3);
  word-break: break-word;
}
.dshrl-hero-desc b { color: var(--dshrl-ink-2); font-weight: 600; }

/* 拓扑：手机 ── 两条通道 ── 这台电脑 */
.dshrl-topo {
  display: grid;
  grid-template-columns: auto minmax(60px, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin: 16px 0 2px;
}
.dshrl-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  width: 96px;
  text-align: center;
}
.dshrl-node-icon {
  width: 46px; height: 46px;
  border-radius: 14px;
  display: grid; place-items: center;
  border: 1px solid var(--dshrl-line);
  background: var(--dshrl-inset);
  color: var(--dshrl-ink-3);
  transition: color .2s, border-color .2s, box-shadow .2s, background .2s;
}
.dshrl-node-icon.is-on {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(150deg,
    color-mix(in srgb, var(--dshrl-accent) 52%, #ffffff),
    var(--dshrl-accent));
  box-shadow: 0 6px 18px color-mix(in srgb, var(--dshrl-accent) 28%, transparent);
}
.dshrl-node-name { font-size: 12.5px; font-weight: 600; }
.dshrl-node-sub {
  font-size: 10.5px;
  color: var(--dshrl-ink-3);
  font-family: var(--dshrl-mono);
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dshrl-links { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
.dshrl-linkrow { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dshrl-linkrow-tag {
  flex: none;
  width: 40px;
  font-size: 11px;
  color: var(--dshrl-ink-3);
  text-align: right;
}
.dshrl-line {
  position: relative;
  flex: 1;
  min-width: 16px;
  height: 2px;
  border-radius: 2px;
  background-image: repeating-linear-gradient(90deg,
    var(--dshrl-line-2) 0 5px, transparent 5px 11px);
}
.dshrl-line::after {
  content: '';
  position: absolute;
  right: -1px; top: -3px;
  width: 0; height: 0;
  border-left: 5px solid var(--dshrl-line-2);
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
}
.dshrl-linkrow.is-on .dshrl-line {
  background-image: repeating-linear-gradient(90deg,
    var(--dshrl-ok) 0 5px, transparent 5px 11px);
  animation: dshrl-flow 1.15s linear infinite;
}
.dshrl-linkrow.is-on .dshrl-line::after { border-left-color: var(--dshrl-ok); }
.dshrl-linkrow.is-pub.is-on .dshrl-line {
  background-image: repeating-linear-gradient(90deg,
    var(--dshrl-accent) 0 5px, transparent 5px 11px);
  animation-direction: reverse;
}
.dshrl-linkrow.is-pub.is-on .dshrl-line::after { border-left-color: var(--dshrl-accent); }
@keyframes dshrl-flow {
  from { background-position: 0 0 }
  to { background-position: 11px 0 }
}
.dshrl-linkrow-val {
  flex: none;
  max-width: 42%;
  font-size: 10.5px;
  font-family: var(--dshrl-mono);
  color: var(--dshrl-ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-linkrow-val.is-on { color: var(--dshrl-ok); }
.dshrl-linkrow.is-pub .dshrl-linkrow-val.is-on { color: color-mix(in srgb, var(--dshrl-accent) 85%, var(--dshrl-ink-1)); }

/* 指标条 */
.dshrl-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  margin-top: 15px;
}
@media (max-width: 700px) { .dshrl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.dshrl-stat {
  border: 1px solid var(--dshrl-line);
  border-radius: 11px;
  background: var(--dshrl-inset);
  padding: 8px 11px;
  min-width: 0;
}
.dshrl-stat-label { font-size: 10.5px; color: var(--dshrl-ink-3); letter-spacing: .3px; }
.dshrl-stat-value {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-stat-value.is-mono { font-family: var(--dshrl-mono); font-size: 12.5px; font-weight: 500; }

/* 总览底部：端口编辑 + 自动启动开关，两边分列 */
.dshrl-hero-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 10px;
  margin-top: 13px;
  border-top: 1px solid var(--dshrl-line);
}
.dshrl-foot-group { display: flex; align-items: center; gap: 7px; min-width: 0; }
.dshrl-foot-group.is-right { margin-left: auto; }
.dshrl-foot-label { font-size: 11.5px; color: var(--dshrl-ink-3); }

/* ── 按钮 ─────────────────────────────────────────────────────────────── */

.dshrl-btn {
  appearance: none;
  border: 1px solid var(--dshrl-line-2);
  background: var(--dshrl-bg-3);
  color: var(--dshrl-ink-1);
  border-radius: 9px;
  padding: 7px 13px;
  font-size: 12.5px;
  font-family: inherit;
  cursor: pointer;
  transition: background .14s, border-color .14s, opacity .14s, transform .06s;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dshrl-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, #34343c); }
.dshrl-btn:active:not(:disabled) { transform: translateY(1px); }
.dshrl-btn:disabled { opacity: .45; cursor: default; }
.dshrl-btn-primary {
  background: var(--dshrl-brand);
  border-color: transparent;
  color: #fff;
  font-weight: 500;
  box-shadow: 0 6px 16px color-mix(in srgb, var(--dshrl-brand) 28%, transparent);
}
.dshrl-btn-primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--dshrl-brand); }
.dshrl-btn-danger { color: var(--dshrl-err); border-color: color-mix(in srgb, var(--dshrl-err) 38%, transparent); }
.dshrl-btn-sm { padding: 4px 9px; font-size: 11.5px; border-radius: 7px; }
.dshrl-btn-ghost { background: none; border-color: transparent; color: var(--dsw-alias-link, #7aa2ff); padding: 4px 6px; }
.dshrl-btn-ghost:hover:not(:disabled) { background: color-mix(in srgb, currentColor 12%, transparent); }

/* 小转圈：隧道申请域名时用 */
.dshrl-spin {
  width: 12px; height: 12px;
  border-radius: 50%;
  border: 1.6px solid color-mix(in srgb, currentColor 28%, transparent);
  border-top-color: currentColor;
  animation: dshrl-turn .8s linear infinite;
  flex: none;
}
@keyframes dshrl-turn { to { transform: rotate(360deg) } }

/* ── 接入方式卡片 ─────────────────────────────────────────────────────── */

.dshrl-entry { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 560px) { .dshrl-entry { grid-template-columns: minmax(0, 1fr); } }

.dshrl-qr {
  width: 124px;
  padding: 7px;
  background: #fff;
  border-radius: 12px;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, .12);
}
.dshrl-qr svg { display: block; width: 110px; height: 110px; }
.dshrl-qr-ph {
  width: 124px;
  height: 124px;
  border: 1px dashed var(--dshrl-line-2);
  border-radius: 12px;
  display: grid;
  place-items: center;
  text-align: center;
  color: var(--dshrl-ink-3);
  font-size: 11.5px;
  padding: 10px;
  box-sizing: border-box;
  background: var(--dshrl-inset);
}

.dshrl-entry-body { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.dshrl-entry-line { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.dshrl-entry-state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--dshrl-ink-3);
}
.dshrl-entry-state.is-on { color: var(--dshrl-ok); }
.dshrl-entry-state.is-err { color: var(--dshrl-err); }
.dshrl-entry-note { font-size: 11.5px; color: var(--dshrl-ink-3); line-height: 1.5; }
.dshrl-entry-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

.dshrl-link {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--dshrl-line);
  border-radius: 9px;
  background: var(--dshrl-inset);
  padding: 5px 6px 5px 10px;
  min-width: 0;
}
.dshrl-link-text {
  flex: 1;
  min-width: 0;
  font-family: var(--dshrl-mono);
  font-size: 11px;
  color: var(--dshrl-ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dshrl-select {
  /* 保留系统箭头：这一项是「多网卡里选一块」，没有箭头就看不出可点。 */
  background: var(--dshrl-inset);
  border: 1px solid var(--dshrl-line);
  border-radius: 8px;
  color: var(--dshrl-ink-2);
  font-family: var(--dshrl-mono);
  font-size: 11.5px;
  padding: 5px 8px;
  outline: none;
  max-width: 100%;
}
.dshrl-select:focus { border-color: var(--dshrl-brand); }

/* ── 配对码 ───────────────────────────────────────────────────────────── */

.dshrl-code-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.dshrl-code-big {
  font-family: var(--dshrl-mono);
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 4px;
  color: var(--dshrl-ink-1);
  line-height: 1.1;
}
.dshrl-code-big.is-muted { color: var(--dshrl-ink-3); font-size: 14px; letter-spacing: 0; font-weight: 400; }

/* ── 设备 ─────────────────────────────────────────────────────────────── */

.dshrl-devs { display: flex; flex-direction: column; gap: 2px; }
.dshrl-dev {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 8px;
  border-radius: 11px;
  min-width: 0;
  transition: background .14s;
}
.dshrl-dev:hover { background: var(--dshrl-inset); }
.dshrl-dev-avatar {
  width: 32px; height: 32px;
  border-radius: 10px;
  flex: none;
  display: grid; place-items: center;
  background: var(--dshrl-inset);
  color: var(--dshrl-ink-3);
}
.dshrl-dev.is-live .dshrl-dev-avatar {
  background: color-mix(in srgb, var(--dshrl-ok) 16%, transparent);
  color: var(--dshrl-ok);
}
.dshrl-dev-main { flex: 1; min-width: 0; }
.dshrl-dev-name {
  font-size: 12.5px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dshrl-dev-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshrl-dev-meta {
  font-size: 11px;
  color: var(--dshrl-ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-badge {
  flex: none;
  font-size: 10.5px;
  padding: 1px 7px;
  border-radius: 5px;
  background: var(--dshrl-bg-3);
  color: var(--dshrl-ink-3);
  white-space: nowrap;
}
.dshrl-badge.is-live {
  background: color-mix(in srgb, var(--dshrl-ok) 16%, transparent);
  color: var(--dshrl-ok);
}

/* ── 日志 ─────────────────────────────────────────────────────────────── */

.dshrl-events { display: flex; flex-direction: column; gap: 2px; max-height: 208px; overflow: auto; }
.dshrl-event {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 11.5px;
  min-width: 0;
  padding: 3px 0;
}
.dshrl-event-dot {
  flex: none;
  width: 5px; height: 5px;
  border-radius: 50%;
  background: var(--dshrl-ink-3);
  opacity: .6;
  transform: translateY(-2px);
}
.dshrl-event-dot.is-warn { background: var(--dshrl-warn); opacity: 1; }
.dshrl-event-dot.is-error { background: var(--dshrl-err); opacity: 1; }
.dshrl-event-time { flex: none; color: var(--dshrl-ink-3); font-family: var(--dshrl-mono); font-size: 10.5px; }
.dshrl-event-text { min-width: 0; word-break: break-word; color: var(--dshrl-ink-2); }
.dshrl-event-text.is-warn { color: color-mix(in srgb, var(--dshrl-warn) 80%, var(--dshrl-ink-1)); }
.dshrl-event-text.is-error { color: color-mix(in srgb, var(--dshrl-err) 82%, var(--dshrl-ink-1)); }

/* ── 表单 / 开关 ──────────────────────────────────────────────────────── */

.dshrl-rows { display: flex; flex-direction: column; }
.dshrl-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
  border-top: 1px solid var(--dshrl-line);
  min-width: 0;
}
.dshrl-row:first-child { border-top: none; }
.dshrl-row-label { color: var(--dshrl-ink-3); font-size: 12px; flex: none; }
.dshrl-row-value {
  margin-left: auto;
  color: var(--dshrl-ink-2);
  font-size: 12px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-mono { font-family: var(--dshrl-mono); }
.dshrl-ok { color: var(--dshrl-ok); }
.dshrl-bad { color: var(--dshrl-err); }
.dshrl-warn { color: var(--dshrl-warn); }

.dshrl-field { display: flex; gap: 7px; align-items: center; min-width: 0; }
.dshrl-input {
  flex: 1;
  min-width: 0;
  appearance: none;
  background: var(--dshrl-inset);
  border: 1px solid var(--dshrl-line);
  border-radius: 8px;
  color: var(--dshrl-ink-1);
  font-family: var(--dshrl-mono);
  font-size: 12px;
  padding: 6px 9px;
  outline: none;
  transition: border-color .14s;
}
.dshrl-input:focus { border-color: var(--dshrl-brand); }
.dshrl-input.is-narrow { max-width: 92px; }

.dshrl-switch {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 10px;
  margin-top: 11px;
  border-top: 1px solid var(--dshrl-line);
}
.dshrl-switch-text { flex: 1; min-width: 0; font-size: 12px; }
.dshrl-switch-desc { font-size: 11px; color: var(--dshrl-ink-3); }
.dshrl-toggle {
  position: relative;
  flex: none;
  width: 38px; height: 21px;
  border-radius: 999px;
  border: 1px solid var(--dshrl-line-2);
  background: var(--dshrl-bg-1);
  cursor: pointer;
  transition: background .16s, border-color .16s;
  padding: 0;
}
.dshrl-toggle::after {
  content: '';
  position: absolute;
  top: 2px; left: 2px;
  width: 15px; height: 15px;
  border-radius: 50%;
  background: var(--dshrl-ink-3);
  transition: transform .16s, background .16s;
}
.dshrl-toggle.is-on {
  background: color-mix(in srgb, var(--dshrl-accent) 26%, transparent);
  border-color: color-mix(in srgb, var(--dshrl-accent) 70%, transparent);
}
.dshrl-toggle.is-on::after { transform: translateX(17px); background: var(--dshrl-accent); }
.dshrl-toggle:disabled { opacity: .5; cursor: default; }

/* ── 提示 / 空态 / toast ──────────────────────────────────────────────── */

.dshrl-banner {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 13px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--dshrl-err) 34%, transparent);
  background: color-mix(in srgb, var(--dshrl-err) 9%, transparent);
  font-size: 12.5px;
}
.dshrl-banner-warn {
  border-color: color-mix(in srgb, var(--dshrl-warn) 34%, transparent);
  background: color-mix(in srgb, var(--dshrl-warn) 9%, transparent);
}
.dshrl-banner-text { flex: 1; min-width: 0; }

.dshrl-empty {
  padding: 16px 8px 10px;
  text-align: center;
  color: var(--dshrl-ink-3);
  font-size: 12px;
}

.dshrl-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  background: var(--dshrl-bg-3);
  border: 1px solid var(--dshrl-line-2);
  color: var(--dshrl-ink-1);
  border-radius: 9px;
  padding: 8px 15px;
  font-size: 12.5px;
  z-index: 9999;
  box-shadow: 0 10px 28px rgba(0, 0, 0, .3);
  animation: dshrl-rise .16s ease-out;
}
`

/** 注入样式；返回卸载函数。 */
export function installStyles() {
  const existing = document.getElementById(STYLE_ID)
  if (existing) existing.remove()
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.dataset.dshRemoteLink = '1'
  el.textContent = CSS
  document.head.appendChild(el)
  return () => {
    el.remove()
  }
}
