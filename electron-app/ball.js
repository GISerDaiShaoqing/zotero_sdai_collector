// 悬浮小球：单击呼出主面板；按住任意位置拖动移位；右键快捷菜单；角标显示待确认数量
const badge = document.getElementById('badge');
const ball = document.getElementById('ball');

// 右键 anywhere：快捷菜单（面板/重弹待确认/恢复·暂停监听/重启/退出）
ball.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  window.api.ballMenu();
});

// 整球统一手感：单击=面板，按住拖动=移位。此前外圈用 -webkit-app-region: drag 系统拖动，
// 拖动区吞掉全部鼠标事件——右键菜单弹不出来、中心命中区不可拖；改指针事件后三手势全通。
// 点击与拖动按位移阈值区分（≤5px 算点击）；指针捕获保证拖出小窗外事件不中断
let press = null;
ball.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  press = { sx: e.screenX, sy: e.screenY, moved: false };
  try { ball.setPointerCapture(e.pointerId); } catch {}
});
ball.addEventListener('pointermove', (e) => {
  if (!press) return;
  if (!(e.buttons & 1)) { press = null; return; }   // 按键已松（事件逃逸兜底）
  const dx = e.screenX - press.sx, dy = e.screenY - press.sy;
  if (!press.moved && Math.hypot(dx, dy) < 5) return;   // 未过阈值：仍按点击对待
  window.api.ballMove(dx, dy);
  press.sx = e.screenX; press.sy = e.screenY;
  press.moved = true;
});
const endPress = (e) => {
  if (!press) return;
  const wasClick = !press.moved;
  press = null;
  try { ball.releasePointerCapture(e.pointerId); } catch {}
  if (wasClick) window.api.ballClick();
};
ball.addEventListener('pointerup', endPress);
ball.addEventListener('pointercancel', () => { press = null; });

// 球面 = 应用图标本体（主进程注入 icon.png 的 dataURL；圆形裁掉方角呈现「汇流 Z」）
window.api.onBallIcon((dataUrl) => {
  if (dataUrl) ball.style.backgroundImage = `url("${dataUrl}")`;
});

window.api.onBallState((s) => {
  // 三态：常态深青 / 待确认（红角标+红描边）/ 暂停监听（灰化+斜杠，优先级最高）
  const paused = !!(s && s.listening === false);
  const pending = !paused && !!s && s.nPending > 0;
  if (pending) badge.textContent = s.nPending > 99 ? '99+' : String(s.nPending);
  badge.classList.toggle('hidden', !pending);
  ball.classList.toggle('alert', pending);
  ball.classList.toggle('paused', paused);
});
