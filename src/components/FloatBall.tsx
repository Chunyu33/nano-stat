/**
 * 桌面悬浮球组件（v2 · 方向 A「墨玉」）
 *
 * 液态内存球：液面高度 = 内存使用率，Canvas 2D 逐帧绘制。
 * 物理全在前端：欠阻尼弹簧让液面晃动，拖动窗口的位移速度换算为液面
 * 倾斜与涌动（重力感），松手后回正并荡几下。
 *
 * 渲染与 v1 的差别（见设计稿 悬浮球设计稿.html 方向 A）：
 * - 球面感：偏心径向渐变玻璃底（左上受光）+ 内缘暗角 + 左上柔光斑，
 *   替代 v1 的平涂色块
 * - 液体质感：翡翠绿竖向渐变 + 液面月牙高光线（微辉光）+ 折射亮带
 * - 读数：大号数字带轻投影，副行 mono 小字
 *
 * 交互模型（不变）：
 * - 整球可拖动：位移超 CLICK_SLOP 才进入系统拖动，否则视为点击
 * - 点击触发 release_memory（复用全局命令：冷却联动与前台游戏保护在后端）
 * - 拖动停止 500ms 后节流保存位置，重启还原
 *
 * 主题适配：跟随应用深浅主题。主题存于 localStorage（同源窗口共享），
 * 主窗口切换时通过 storage 事件实时同步；「跟随系统」档走 prefers-color-scheme。
 */

import { useEffect, useRef, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { getFloatballStats, releaseMemory, saveFloatballPosition } from '../api/hardware';
import { THEME_STORAGE_KEY, type ThemeMode } from '../hooks/useTheme';

/* ============ 皮肤定义（方向 A 的深浅两版） ============ */

interface BallSkin {
  /** 玻璃球面：偏心径向渐变三档（左上亮 → 边缘暗） */
  glassHi: string;
  glassMid: string;
  glassLo: string;
  /** 液体竖向渐变两档 */
  liquidHi: string;
  liquidLo: string;
  /** 液面月牙高光及其辉光、液面下折射带 */
  meniscus: string;
  meniscusGlow: string;
  band: string;
  /** 内缘暗角（球面纵深）与左上柔光斑 */
  depth: string;
  specHi: string;
  /** 外圈描边与各文字色 */
  ring: string;
  ink: string;
  inkShadow: string;
  inkSub: string;
  /** 液体内文字色：读数随液面位置自适应切换（液体上用亮色才可读） */
  liquidInk: string;
  liquidInkSub: string;
  bubble: string;
  spin: string;
  floatInk: string;
  toastInk: string;
}

const SKINS: Record<'dark' | 'light', BallSkin> = {
  dark: {
    glassHi: 'rgba(210, 225, 235, 0.10)',
    glassMid: 'rgba(18, 24, 34, 0.72)',
    glassLo: 'rgba(6, 9, 14, 0.92)',
    liquidHi: 'rgba(16, 185, 129, 0.78)',
    liquidLo: 'rgba(4, 90, 66, 0.94)',
    meniscus: '#6ee7b7',
    meniscusGlow: 'rgba(110, 231, 183, 0.75)',
    band: 'rgba(167, 243, 208, 0.22)',
    depth: 'rgba(2, 12, 9, 0.46)',
    specHi: 'rgba(255, 255, 255, 0.16)',
    ring: 'rgba(255, 255, 255, 0.26)',
    ink: '#ffffff',
    inkShadow: 'rgba(0, 0, 0, 0.45)',
    inkSub: 'rgba(255, 255, 255, 0.78)',
    liquidInk: '#ffffff',
    liquidInkSub: 'rgba(255, 255, 255, 0.82)',
    bubble: 'rgba(190, 255, 225, 0.5)',
    spin: 'rgba(255, 255, 255, 0.9)',
    floatInk: '#a7f3d0',
    toastInk: 'rgba(254, 202, 202, 0.95)',
  },
  light: {
    // 浅色：玻璃转白，暗角换成蓝灰，文字转深色，液体压深保对比
    glassHi: 'rgba(255, 255, 255, 0.55)',
    glassMid: 'rgba(235, 240, 246, 0.66)',
    glassLo: 'rgba(206, 214, 226, 0.84)',
    liquidHi: 'rgba(5, 150, 105, 0.50)',
    liquidLo: 'rgba(4, 108, 78, 0.78)',
    meniscus: '#34d399',
    meniscusGlow: 'rgba(52, 211, 153, 0.55)',
    band: 'rgba(52, 211, 153, 0.22)',
    depth: 'rgba(70, 90, 110, 0.30)',
    specHi: 'rgba(255, 255, 255, 0.50)',
    ring: 'rgba(15, 23, 42, 0.22)',
    ink: '#0b1220',
    inkShadow: 'rgba(255, 255, 255, 0.55)',
    inkSub: 'rgba(15, 23, 32, 0.72)',
    liquidInk: '#ffffff',
    liquidInkSub: 'rgba(255, 255, 255, 0.85)',
    bubble: 'rgba(6, 95, 70, 0.45)',
    spin: 'rgba(15, 23, 32, 0.75)',
    floatInk: '#047857',
    toastInk: 'rgba(153, 27, 27, 0.92)',
  },
};

/* ============ 物理常量（与设计稿一致） ============ */

/** 液面弹簧参数：欠阻尼（阻尼比 < 1），目标变化后来回晃几下再停 */
const LEVEL_STIFFNESS = 60;
const LEVEL_DAMPING = 7.5;
/** 倾斜弹簧参数：阻尼更低，拖动结束后来回荡几下，是"重力感"的主要来源 */
const TILT_STIFFNESS = 34;
const TILT_DAMPING = 5.5;
/** 判定"点击"的最大位移（逻辑像素）：以内算点击，超过进入窗口拖动 */
const CLICK_SLOP = 4;
/** 拖动停止多久后视为松手（倾斜目标回正）与保存位置 */
const SETTLE_MS = 120;
const SAVE_DELAY_MS = 500;

/** 球内上升的气泡 */
interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  wob: number;
}

/** 液体模拟状态（rAF 循环与事件中更新，不触发 React 渲染） */
interface SimState {
  /** 目标液面 0..1（= 内存使用率） */
  targetLevel: number;
  /** 当前液面（弹簧追踪目标） */
  level: number;
  levelV: number;
  /** 当前倾斜角（弧度） */
  tilt: number;
  tiltV: number;
  /** 拖动速度换算出的目标倾角 */
  tiltTarget: number;
  /** 两条波浪的相位 */
  wave1: number;
  wave2: number;
  /** 飞溅振幅 (px)，指数衰减 */
  splash: number;
  bubbles: Bubble[];
  /** 释放过程中持续冒泡 */
  bubbling: boolean;
  /** 上次窗口物理 x（算拖动速度用）；0 表示尚未收到移动事件 */
  lastPhysX: number;
  lastMoveAt: number;
  lastTs: number;
}

/** Canvas 直接读取的展示数据（每秒轮询不触发 React 渲染） */
interface ViewState {
  percent: number;
  usedG: number;
  totalG: number;
  /** 释放成功后向上飘的文字（如 "-1.2G"） */
  floatText: { text: string; until: number } | null;
  /** 释放受限/失败的短提示（完整原因放根节点 title 悬停查看） */
  toast: { text: string; until: number } | null;
  releasing: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function newSim(): SimState {
  return {
    targetLevel: 0.5,
    level: 0.5,
    levelV: 0,
    tilt: 0,
    tiltV: 0,
    tiltTarget: 0,
    wave1: 0,
    wave2: 0,
    splash: 0,
    bubbles: [],
    bubbling: false,
    lastPhysX: 0,
    lastMoveAt: 0,
    lastTs: 0,
  };
}

/** 球体几何：圆心取窗口中心，半径取短边——窗口若非正方形，圆也不会被拉伸 */
function ballGeom(w: number, h: number): { cx: number; cy: number; r: number } {
  return { cx: w / 2, cy: h / 2, r: Math.min(w, h) / 2 - 3 };
}

/** 液面高度函数：基础高度 + 拖动倾斜 + 双正弦波（振幅随飞溅增大） */
function surfaceYOf(s: SimState, w: number, h: number, x: number): number {
  const { cx, cy, r } = ballGeom(w, h);
  const amp = 1.2 + s.splash;
  const wave =
    amp * Math.sin((x - cx) * 0.13 + s.wave1) * 0.62 +
    amp * Math.sin((x - cx) * 0.211 - s.wave2) * 0.38;
  return cy + r - 2 * r * s.level + Math.tan(s.tilt) * (x - cx) + wave;
}

/** 推进一帧物理：液面/倾斜弹簧、波浪相位、飞溅衰减、气泡运动 */
function stepSim(s: SimState, dt: number, w: number, h: number) {
  // 液面欠阻尼弹簧：目标变化 / 释放回落时自然晃动
  const a = (s.targetLevel - s.level) * LEVEL_STIFFNESS - s.levelV * LEVEL_DAMPING;
  s.levelV += a * dt;
  s.level += s.levelV * dt;

  // 松手后倾斜目标回正，弹簧低阻尼回正过程产生"荡回来"的重力感
  if (performance.now() - s.lastMoveAt > SETTLE_MS) {
    s.tiltTarget = 0;
  }
  const ta = (s.tiltTarget - s.tilt) * TILT_STIFFNESS - s.tiltV * TILT_DAMPING;
  s.tiltV += ta * dt;
  s.tilt += s.tiltV * dt;

  // 波浪相位推进；飞溅指数衰减
  s.wave1 += dt * 2.1;
  s.wave2 += dt * 3.3;
  s.splash *= Math.exp(-dt * 2.8);

  // 释放中按概率生成气泡；气泡到液面时消失
  const { cx, cy, r } = ballGeom(w, h);
  if (s.bubbling && Math.random() < dt * 7 && s.bubbles.length < 14) {
    s.bubbles.push({
      x: cx + (Math.random() - 0.5) * 2 * r * 0.8,
      y: cy + r * 0.85,
      r: 1.5 + Math.random() * 2,
      vy: -(18 + Math.random() * 16),
      wob: Math.random() * Math.PI * 2,
    });
  }
  s.bubbles = s.bubbles.filter(b => {
    b.y += b.vy * dt;
    b.wob += dt * 6;
    b.x += Math.sin(b.wob) * 4 * dt;
    return b.y > surfaceYOf(s, w, h, b.x) + b.r;
  });
}

/**
 * 画布绘制（方向 A）：玻璃球面 → 液体 → 月牙光/折射带 → 气泡 →
 * 内缘暗角 + 柔光斑 → 读数 → 外圈。顺序保证"液体在玻璃之内、
 * 反光在液体之上"的真实感层次
 */
function drawSim(ctx: CanvasRenderingContext2D, s: SimState, view: ViewState, w: number, h: number, skin: BallSkin) {
  ctx.clearRect(0, 0, w, h);
  const { cx, cy, r } = ballGeom(w, h);

  // 1 球面基底：偏心径向渐变（左上受光、右下沉），替代 v1 平涂
  const base = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.52, r * 0.1, cx, cy, r * 1.06);
  base.addColorStop(0, skin.glassHi);
  base.addColorStop(0.55, skin.glassMid);
  base.addColorStop(1, skin.glassLo);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // 2 液体：沿液面函数逐列构建路径后填充
  const surfaceBase = cy + r - 2 * r * s.level;
  const liquidGrad = ctx.createLinearGradient(0, surfaceBase - 6, 0, cy + r);
  liquidGrad.addColorStop(0, skin.liquidHi);
  liquidGrad.addColorStop(1, skin.liquidLo);
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  for (let x = cx - r; x <= cx + r; x += 2) {
    ctx.lineTo(x, surfaceYOf(s, w, h, x));
  }
  ctx.lineTo(cx + r, cy + r);
  ctx.closePath();
  ctx.fillStyle = liquidGrad;
  ctx.fill();

  // 3 液面月牙高光（微辉光）+ 下方折射亮带（暗示玻璃厚度）
  ctx.beginPath();
  for (let x = cx - r; x <= cx + r; x += 2) {
    const y = surfaceYOf(s, w, h, x);
    if (x === cx - r) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = skin.meniscus;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = skin.meniscusGlow;
  ctx.shadowBlur = 6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  for (let x = cx - r; x <= cx + r; x += 2) {
    const y = surfaceYOf(s, w, h, x) + 2.5;
    if (x === cx - r) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = skin.band;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 4 气泡：液体区域内的上升空心圆
  ctx.strokeStyle = skin.bubble;
  ctx.lineWidth = 1;
  for (const b of s.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5 内缘暗角（球面纵深）+ 左上柔光斑（玻璃反光）
  const vignette = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.82, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, skin.depth);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  const spec = ctx.createRadialGradient(cx - r * 0.42, cy - r * 0.52, 1, cx - r * 0.42, cy - r * 0.52, r * 0.5);
  spec.addColorStop(0, skin.specHi);
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spec;
  ctx.fillRect(0, 0, w, h);

  // 6 中心读数：释放中转圈，否则百分比 + 已用/总量。
  // 颜色随位置自适应：压在液体上用亮色，悬在玻璃上用深浅主题各自的可读色；
  // 字号随球径等比缩放（k = 相对 96px 基准球的缩放系数）
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const k = r / 45;
  const surfaceMid = surfaceYOf(s, w, h, cx);
  if (view.releasing) {
    ctx.beginPath();
    ctx.arc(cx, cy - 4 * k, 9 * k, s.wave2, s.wave2 + Math.PI * 1.4);
    ctx.strokeStyle = skin.spin;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = skin.inkSub;
    ctx.font = `${Math.round(9 * k)}px "Segoe UI", "Microsoft YaHei", sans-serif`;
    ctx.fillText('释放中', cx, cy + 18 * k);
  } else {
    const pctInLiquid = cy - 5 * k > surfaceMid;
    const subInLiquid = cy + 14 * k > surfaceMid;
    ctx.fillStyle = pctInLiquid ? skin.liquidInk : skin.ink;
    ctx.font = `600 ${Math.round(21 * k)}px "Segoe UI", "Microsoft YaHei", sans-serif`;
    ctx.shadowColor = skin.inkShadow;
    ctx.shadowBlur = 4;
    ctx.fillText(`${view.percent}%`, cx, cy - 5 * k);
    ctx.shadowBlur = 0;
    ctx.fillStyle = subInLiquid ? skin.liquidInkSub : skin.inkSub;
    ctx.font = `${Math.round(10 * k)}px "Cascadia Mono", Consolas, monospace`;
    ctx.fillText(`${view.usedG.toFixed(1)} / ${view.totalG.toFixed(0)}G`, cx, cy + 14 * k);
  }

  // 释放成功的飘字：向上飘 + 淡出
  if (view.floatText && performance.now() < view.floatText.until) {
    const progress = 1 - (view.floatText.until - performance.now()) / 2500;
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = skin.floatInk;
    ctx.font = `600 ${Math.round(13 * k)}px "Segoe UI", sans-serif`;
    ctx.fillText(view.floatText.text, cx, cy - r * 0.52 - progress * 10);
    ctx.globalAlpha = 1;
  }

  // 释放受限/失败的短提示（底部，最多显示 3 秒）
  if (view.toast && performance.now() < view.toast.until) {
    ctx.fillStyle = skin.toastInk;
    ctx.font = `${Math.round(8.5 * k)}px "Segoe UI", "Microsoft YaHei", sans-serif`;
    ctx.fillText(view.toast.text, cx, h - 10);
  }

  ctx.restore();

  // 7 外圈：玻璃高光描边（分离度，深浅主题各自取色）
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = skin.ring;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/**
 * 悬浮球主题解析：读 localStorage 里主窗口的主题设置（同源共享），
 * storage 事件实时跟随主窗口切换；「跟随系统」档走 prefers-color-scheme
 */
function useBallSkin(): BallSkin {
  const [skinName, setSkinName] = useState<'dark' | 'light'>(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    if (stored === 'light') return 'light';
    if (stored === 'dark') return 'dark';
    // 未记录或跟随系统：以系统主题为准
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    // storage 事件只在同 origin 的其他窗口触发——正好覆盖"主窗口改主题、悬浮球跟随"
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      if (e.newValue === 'light' || e.newValue === 'dark') {
        setSkinName(e.newValue);
      } else if (e.newValue === 'system' || e.newValue === null) {
        setSkinName(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      }
    };
    // 「跟随系统」档还要监听系统主题变化
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystem = (e: MediaQueryListEvent) => {
      if ((localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null) === 'system') {
        setSkinName(e.matches ? 'dark' : 'light');
      }
    };
    window.addEventListener('storage', onStorage);
    mq.addEventListener('change', onSystem);
    return () => {
      window.removeEventListener('storage', onStorage);
      mq.removeEventListener('change', onSystem);
    };
  }, []);

  return SKINS[skinName];
}

export function FloatBall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<SimState>(newSim());
  const viewRef = useRef<ViewState>({
    percent: 0,
    usedG: 0,
    totalG: 0,
    floatText: null,
    toast: null,
    releasing: false,
  });
  const dragRef = useRef<{ startX: number; startY: number; dragging: boolean } | null>(null);
  const releasingRef = useRef(false);
  const [hint, setHint] = useState('点击释放内存 · 拖动移动位置');

  // 主题皮肤：跟随应用深浅主题；变更同步给渲染循环（rAF 每帧读 ref，无需重启循环）
  const skin = useBallSkin();
  const skinRef = useRef(skin);
  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);

  // 渲染循环：推进物理并逐帧重绘
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 高分屏适配 + 实际窗口尺寸：窗口本应恒为 96×96，但 Windows 可能按
    // 系统最小宽度钳制出非正方形——圆形按短边绘制并居中，绝不拉伸成椭圆
    const dpr = window.devicePixelRatio || 1;
    const fit = () => {
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();

    // 窗口尺寸/DPI 变化时重设画布背面尺寸
    let unresized: (() => void) | undefined;
    void (async () => {
      const un = await getCurrentWindow().onResized(fit);
      unresized = un;
    })();

    let raf = 0;
    const loop = (ts: number) => {
      const s = simRef.current;
      // 首帧建立时间基准；切后台回来 dt 突刺要钳制，防止弹簧一步飞出球
      const dt = s.lastTs > 0 ? Math.min((ts - s.lastTs) / 1000, 0.05) : 0.016;
      s.lastTs = ts;
      // 逻辑尺寸 = 画布背面 / DPR（跟随 fit 后的实时值）
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      stepSim(s, dt, w, h);
      drawSim(ctx, s, viewRef.current, w, h, skinRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (unresized) unresized();
    };
  }, []);

  // 每秒轮询轻量内存数据，更新目标液面与读数
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const stats = await getFloatballStats();
        if (!alive) return;
        const total = stats.total_mb || 1;
        const view = viewRef.current;
        view.percent = Math.round((stats.used_mb / total) * 100);
        view.usedG = stats.used_mb / 1024;
        view.totalG = total / 1024;
        const s = simRef.current;
        // 液面变化激发飞溅：缓变只有细波，突变晃得更明显
        const delta = Math.abs(stats.used_mb / total - s.targetLevel);
        s.splash = clamp(s.splash + delta * 140, s.splash, 8);
        s.targetLevel = stats.used_mb / total;
      } catch {
        // 轮询失败保持上次液面，下一秒再试
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  // 窗口移动事件：喂倾斜模拟 + 停止 500ms 后保存位置
  useEffect(() => {
    const win = getCurrentWindow();
    let unlisten: (() => void) | undefined;
    let saveTimer: number | null = null;
    let disposed = false;

    void (async () => {
      // 物理像素 → 逻辑像素换算系数（与后端保存/还原口径一致）
      const scale = await win.scaleFactor();
      if (disposed) return;
      const un = await win.onMoved(({ payload }) => {
        const s = simRef.current;
        if (s.lastPhysX !== 0 || s.lastMoveAt !== 0) {
          const now = performance.now();
          const dt = Math.max(now - s.lastMoveAt, 8);
          // 拖动速度 → 目标倾角：液体被"甩"向拖动反方向（重力感）
          const vx = (payload.x - s.lastPhysX) / dt;
          s.tiltTarget = clamp(vx * 1.1, -0.45, 0.45);
        }
        s.lastPhysX = payload.x;
        s.lastMoveAt = performance.now();
        const lx = payload.x / scale;
        const ly = payload.y / scale;
        if (saveTimer) window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(() => {
          void saveFloatballPosition(lx, ly);
        }, SAVE_DELAY_MS);
      });
      if (disposed) un();
      else unlisten = un;
    })();

    return () => {
      disposed = true;
      if (unlisten) unlisten();
      if (saveTimer) window.clearTimeout(saveTimer);
    };
  }, []);

  // 点击释放：复用全局 release_memory（冷却联动、前台游戏保护、管理员回退都在后端）
  const handleRelease = async () => {
    if (releasingRef.current) return;
    releasingRef.current = true;
    viewRef.current.releasing = true;
    simRef.current.bubbling = true;
    try {
      const result = await releaseMemory();
      const view = viewRef.current;
      if (result.freed_mb > 0) {
        // 用后端回传的释放后可用内存立即换算新液面（不等下一次轮询），动画更跟手
        const total = Math.max(view.totalG * 1024, 1);
        const newLevel = clamp(1 - result.available_after_mb / total, 0.02, 0.98);
        const s = simRef.current;
        s.splash = clamp(Math.abs(s.level - newLevel) * 120 + 3, s.splash, 12);
        s.targetLevel = newLevel;
        view.floatText = { text: `-${(result.freed_mb / 1024).toFixed(1)}G`, until: performance.now() + 2500 };
        setHint('点击释放内存 · 拖动移动位置');
      } else {
        view.floatText = { text: '没有可回收', until: performance.now() + 2200 };
      }
      if (result.error) {
        view.toast = { text: '释放受限', until: performance.now() + 3000 };
        setHint(`释放受限：${result.error}`);
      } else if (result.needs_admin) {
        view.toast = { text: '需管理员权限', until: performance.now() + 3000 };
        setHint('以管理员身份运行可释放更多内存');
      }
    } catch (err) {
      viewRef.current.toast = { text: '释放失败', until: performance.now() + 3000 };
      setHint(`释放失败：${String(err)}`);
    } finally {
      releasingRef.current = false;
      viewRef.current.releasing = false;
      simRef.current.bubbling = false;
    }
  };

  // 指针交互：位移超阈值进入系统拖动，否则抬起视为点击
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, dragging: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.dragging) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (dist > CLICK_SLOP) {
      drag.dragging = true;
      void getCurrentWindow().startDragging();
    }
  };
  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && !drag.dragging) void handleRelease();
  };

  return (
    <div
      className="fb-root"
      title={hint}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <canvas ref={canvasRef} className="fb-canvas" />
    </div>
  );
}
