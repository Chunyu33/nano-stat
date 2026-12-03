/**
 * 一键释放内存按钮（独立组件）
 *
 * 自包含释放动作的全部逻辑，与 UpdateButton 采用相同的组件模式：
 * - 按钮放在硬件信息页顶部工具栏（信息卡片只负责展示，操作入口集中在工具栏）
 * - 释放结果用右上角轻提示展示，几秒后自动消失
 * - 释放期间按钮禁用并转圈；完成后首页每秒轮询会自动刷新内存数值
 */

import { useEffect, useRef, useState } from 'react';
import { Eraser, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { releaseMemory } from '../api/hardware';
import { useT } from '../i18n';
import { memcleanErrorText } from '../i18n/errors';

export function MemoryReleaseButton() {
  // running 时按钮禁用并转圈，避免并发触发两次清理
  const [releasing, setReleasing] = useState(false);
  // 轻提示内容（成功/失败/权限提示共用）
  const [toast, setToast] = useState<string | null>(null);
  // 记录提示的定时器：卸载或再次释放时清掉旧的，避免状态错乱
  const toastTimerRef = useRef<number | null>(null);
  const t = useT();

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // 展示轻提示并在 4 秒后自动消失
  const showToast = (msg: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  };

  // 执行释放：结果与失败原因都通过轻提示反馈
  const handleRelease = async () => {
    if (releasing) {
      return;
    }
    setReleasing(true);
    try {
      const result = await releaseMemory();
      if (result.freed_mb > 0) {
        showToast(t('home.released', { gb: (result.freed_mb / 1024).toFixed(1) }));
      } else {
        // 释放量为 0 或负值（测量期间其他程序分配了内存）时如实提示
        showToast(t('home.releasedNothing'));
      }
      // 后端透出的失败原因按错误码翻译，未识别的码回退原文
      if (result.error || result.error_code) {
        showToast(t('home.limited', { reason: memcleanErrorText(result.error_code, result.error) }));
      } else if (result.needs_admin) {
        // 非管理员运行时待机列表清不掉，释放效果打折，提示用户原因
        showToast(t('home.adminHint'));
      }
    } catch (err) {
      showToast(t('home.failed', { reason: String(err) }));
    } finally {
      setReleasing(false);
    }
  };

  return (
    <>
      {/* 工具栏按钮：与"刷新"按钮同风格，紫色呼应内存卡片的主题色；
          强调色走主题令牌——亮色玻璃上淡紫看不清，深浅主题各自取可读的一档 */}
      <button
        onClick={() => void handleRelease()}
        disabled={releasing}
        title={t('home.releaseTitle')}
        className="flex items-center gap-2 rounded-xl transition-all hover:opacity-80 px-3.5 py-1.5 text-[13px] text-[var(--color-memory-accent)] bg-[var(--color-bg-input)] border border-[var(--color-border-light)] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {releasing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eraser className="w-3.5 h-3.5" />}
        {releasing ? t('home.releasing') : t('home.release')}
      </button>

      {/* 释放结果轻提示：与 UpdateButton 的提示同位置同动画 */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="fixed top-16 right-6 z-[100] px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg backdrop-blur-xl"
            style={{ backgroundColor: 'var(--color-bg-card)', color: 'var(--color-text-primary)', border: '1px solid var(--color-border)' }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
