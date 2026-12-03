/**
 * 与语言绑定的格式化工具
 * 日期时间跟随界面语言，而不是写死 zh-CN
 */

import { getLanguage, type Lang } from './index';

/** 语言 → Intl 区域标识 */
const LOCALE_MAP: Record<Lang, string> = {
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  en: 'en-US',
  ja: 'ja-JP',
};

/** 当前界面语言对应的 Intl 区域 */
export function currentLocale(): string {
  return LOCALE_MAP[getLanguage()];
}

/** 日期 + 时间（首页顶部状态栏），如 2026/12/03 15:47 */
export function formatDateTime(date: Date): string {
  return date.toLocaleString(currentLocale(), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 仅时间（内存卡片的自动释放记录），如 15:47 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString(currentLocale(), { hour: '2-digit', minute: '2-digit' });
}
