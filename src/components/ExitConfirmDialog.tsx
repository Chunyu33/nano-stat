/**
 * 退出应用确认弹窗
 * 玻璃面板材质（与设置/更新弹窗同语言），退出动作危险，用红色主按钮警示
 */

import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { Power } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { useT } from '../i18n';

interface ExitConfirmDialogProps {
  /** 弹窗是否打开 */
  open: boolean;
  /** 打开状态变更回调 */
  onOpenChange: (open: boolean) => void;
}

/** 弹窗过渡动画（与设置弹窗一致） */
const contentMotion = {
  initial: { opacity: 0, scale: 0.95, y: 12 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95, y: 12 },
  transition: { duration: 0.2, ease: 'easeOut' as const },
};

export function ExitConfirmDialog({ open, onOpenChange }: ExitConfirmDialogProps) {
  const t = useT();
  // 确认退出：真正结束进程（区别于标题栏关闭按钮的最小化到托盘）
  const handleConfirmExit = async () => {
    try {
      await invoke('exit_app');
    } catch (err) {
      console.error('Failed to exit app:', err);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            {/* 遮罩层：比设置弹窗更轻，透出背后的光晕 */}
            <Dialog.Overlay forceMount asChild>
              <motion.div className="fixed inset-0 bg-black/45 backdrop-blur-md z-50" {...contentMotion} />
            </Dialog.Overlay>

            <Dialog.Content forceMount asChild>
              <motion.div
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] rounded-2xl glass-panel z-50 overflow-hidden border border-[var(--color-border)]"
                {...contentMotion}
              >
                {/* 标题 */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--color-border)]">
                  <div className="w-8 h-8 rounded-lg bg-red-500/15 flex items-center justify-center">
                    <Power className="w-4 h-4 text-red-400" />
                  </div>
                  <Dialog.Title className="text-base font-semibold text-[var(--color-text-primary)]">
                    {t('exit.title')}
                  </Dialog.Title>
                </div>

                {/* 正文 */}
                <div className="px-5 py-4">
                  <p className="text-[13px] text-[var(--color-text-secondary)] leading-relaxed">
                    {t('exit.body')}
                  </p>
                </div>

                {/* 底部按钮：取消为主操作，退出用红色警示 */}
                <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[var(--color-border)]">
                  <button
                    onClick={() => onOpenChange(false)}
                    className="px-5 py-2 text-[13px] font-medium text-[var(--color-text-secondary)] bg-transparent border border-[var(--color-border)] rounded-xl cursor-pointer transition-all hover:text-[var(--color-text-primary)]"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    onClick={() => void handleConfirmExit()}
                    className="px-5 py-2 text-[13px] font-semibold text-white bg-red-500 border-none rounded-xl cursor-pointer transition-all hover:bg-red-600"
                  >
                    {t('exit.confirm')}
                  </button>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
