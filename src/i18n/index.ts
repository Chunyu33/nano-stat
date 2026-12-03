/**
 * 轻量多语言内核
 *
 * 为什么不用 i18next：本应用有 3 个独立 React root（主窗口 / 悬浮面板 / 悬浮球）
 * 加一段 Canvas 绘制代码，语言状态本来就必须是模块级单例；i18next 也省不掉这层，
 * 却要多背一套 Provider 与类型增强配置。这里用 useSyncExternalStore 直接订阅，
 * 三个窗口共享同一份 localStorage（同源），跨窗口靠 storage 事件同步。
 */

import { useSyncExternalStore } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { Lang, MessageKey, MessageParams } from './types';
import { zhCN } from './locales/zh-CN';
import { zhTW } from './locales/zh-TW';
import { en } from './locales/en';
import { ja } from './locales/ja';

export type { Lang, MessageKey };

/** 语言设置的存储键（与 nanostat-theme 同款，主窗口写入后其余窗口通过 storage 事件同步） */
export const LANGUAGE_STORAGE_KEY = 'nanostat-lang';

/** 语言选项：标签用各自语言书写，不做翻译 */
export const LANGUAGE_OPTIONS: { value: Lang; label: string }[] = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'zh-TW', label: '繁體中文' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
];

const MESSAGES: Record<Lang, typeof zhCN> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  en,
  ja,
};

const SUPPORTED: Lang[] = ['zh-CN', 'zh-TW', 'en', 'ja'];

/**
 * 系统语言 → 支持的语言
 * zh-Hant / zh-TW / zh-HK / zh-MO 归繁中，其余中文归简中，不认识的（含英文）一律回退英文
 */
export function detectLanguage(): Lang {
  const raw = (navigator.language || 'en').toLowerCase();
  if (raw.startsWith('ja')) return 'ja';
  if (raw.includes('hant') || raw === 'zh-tw' || raw === 'zh-hk' || raw === 'zh-mo') return 'zh-TW';
  if (raw.startsWith('zh')) return 'zh-CN';
  return 'en';
}

/** 读取已保存的语言；值非法（旧版本残留、手改坏）时返回 null 走系统检测 */
function readStoredLanguage(): Lang | null {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY) as Lang | null;
    return stored && SUPPORTED.includes(stored) ? stored : null;
  } catch {
    // 隐私模式等场景 localStorage 不可用：不阻断启动，按系统语言走
    return null;
  }
}

let current: Lang = readStoredLanguage() ?? detectLanguage();
const listeners = new Set<() => void>();

/** 同步 <html lang>：CSS 字体栈按它切换（繁中用正黑体、日文用 Yu Gothic） */
function applyDocumentLang() {
  document.documentElement.lang = current;
  // 窗口标题跟着语言走：无边框窗口的标题只在任务栏与 Alt-Tab 里露出
  document.title = t('app.title');
}

/** 把语言推给 Rust：托盘菜单文案与悬浮面板宽度估算都依赖它 */
function notifyBackend(lang: Lang) {
  try {
    // 浏览器里跑（vite dev 无 Tauri 宿主）时 invoke 不可用，忽略即可
    void invoke('apply_language', { lang }).catch(() => {});
  } catch {
    // 同上：非 Tauri 环境静默跳过
  }
}

/** 当前语言 */
export function getLanguage(): Lang {
  return current;
}

/** 切换语言：落盘 + 更新 <html lang> + 通知订阅者 + 通知后端 */
export function setLanguage(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // 存储不可用时本次会话内仍然生效，只是不持久化
  }
  applyDocumentLang();
  listeners.forEach(fn => fn());
  notifyBackend(lang);
}

/** 订阅语言变化（供 useSyncExternalStore 使用） */
export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 按点号路径取文案；任一层缺失返回 undefined，由 t() 回退到简中 */
function resolve(tree: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => {
    if (node && typeof node === 'object' && key in (node as Record<string, unknown>)) {
      return (node as Record<string, unknown>)[key];
    }
    return undefined;
  }, tree);
}

/**
 * 取文案
 * - 函数型文案直接执行（复数规则在语言文件里各自实现）
 * - 字符串型文案替换 {name} 占位
 * - 当前语言缺 key 时回退简中，再缺则返回 key 本身（便于发现漏翻）
 */
export function t(key: MessageKey, params?: MessageParams): string {
  const message = (resolve(MESSAGES[current], key) ?? resolve(zhCN, key)) as
    | string
    | ((p: MessageParams) => string)
    | undefined;

  if (message === undefined) return key;
  if (typeof message === 'function') return message(params ?? {});
  if (!params) return message;
  return message.replace(/\{(\w+)\}/g, (raw, name: string) =>
    params[name] !== undefined ? String(params[name]) : raw,
  );
}

/** 组件内取 t：订阅语言变化，切换后自动重渲染 */
export function useT(): typeof t {
  useSyncExternalStore(subscribeLanguage, getLanguage, getLanguage);
  return t;
}

/** 启动时初始化：设置 <html lang> 并监听其他窗口的语言变更 */
export function initI18n() {
  applyDocumentLang();
  window.addEventListener('storage', event => {
    // storage 事件只在同源的其他窗口触发，正好覆盖"主窗口切语言、悬浮窗跟随"
    if (event.key !== LANGUAGE_STORAGE_KEY) return;
    const next = event.newValue as Lang | null;
    if (!next || !SUPPORTED.includes(next) || next === current) return;
    current = next;
    applyDocumentLang();
    listeners.forEach(fn => fn());
  });
  // 首帧就把语言同步给后端，避免启动时创建的悬浮面板用默认宽度
  notifyBackend(current);
}
