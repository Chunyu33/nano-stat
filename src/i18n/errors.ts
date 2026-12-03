/**
 * 后端错误码 → 本地化文案
 *
 * 后端只回传稳定的错误码（ntdll / missing / denied），具体措辞由前端按语言取，
 * 避免中文错误串直接出现在英文/日文界面里；未识别的码回退后端原文（仅作兜底）。
 */

import { t } from './index';

export function memcleanErrorText(code?: string | null, fallback?: string | null): string {
  switch (code) {
    case 'ntdll':
      return t('error.memclean.ntdll');
    case 'missing':
      return t('error.memclean.missing');
    case 'denied':
      return t('error.memclean.denied');
    default:
      return fallback ?? '';
  }
}
