/**
 * 首页组件
 * 展示硬件概览信息，类似游戏++的布局
 */

import { useHardwareData } from '../hooks/useHardwareData';
import { useMonitorSettings } from '../hooks/useMonitorSettings';
import { HardwareOverviewSection } from '../components/hardware/HardwareOverviewSection';
import { CpuCard, GpuCard, MemoryCard, DiskCard, NetworkCard } from '../components/hardware';
import { MemoryReleaseButton } from '../components/MemoryReleaseButton';
import { Clock, RefreshCw } from 'lucide-react';
import { useT } from '../i18n';
import { formatDateTime } from '../i18n/format';

export function HomePage() {
  // 首页轮询间隔跟随设置里的「刷新间隔」（此前硬编码 1 秒，调整设置不生效）
  const { settings } = useMonitorSettings();
  const { overview, realtime, cpuHistory, gpuHistory, loading, error, refresh } = useHardwareData(settings.refresh_interval);
  // 界面语言：时间格式与文案跟随
  const t = useT();

  // 概览中的静态信息 + 实时的使用率/温度（overview 只低频刷新，使用率须用实时数据）
  const liveCpu = overview
    ? {
        ...overview.cpu,
        usage: realtime?.cpu_usage ?? overview.cpu.usage,
        temperature: realtime?.cpu_temp ?? overview.cpu.temperature,
      }
    : null;

  const liveGpu = overview?.gpu
    ? {
        ...overview.gpu,
        usage: realtime?.gpu_usage ?? overview.gpu.usage,
        temperature: realtime?.gpu_temp ?? overview.gpu.temperature,
      }
    : null;

  // 实时内存数据：内存卡片与 CPU/GPU 卡片一致地每秒刷新。实时流每秒已带回
  // 内存用量与提交内存，overview 仅首次/手动刷新时更新，直接用会让面板数值
  // 停滞；memory_type/frequency 等静态信息仍取自 overview
  const liveMemory = overview
    ? {
        ...overview.memory,
        used: realtime?.memory_used ?? overview.memory.used,
        available: realtime?.memory_available ?? overview.memory.available,
        usage: realtime?.memory_usage ?? overview.memory.usage,
        commit_used: realtime?.commit_used ?? overview.memory.commit_used,
        commit_limit: realtime?.commit_limit ?? overview.memory.commit_limit,
      }
    : null;

  // 左侧硬件概览面板与右侧卡片共用同一套实时合并结果，
  // 概览里的处理器/显卡/内存行也保持每秒刷新
  const liveOverview = overview
    ? { ...overview, cpu: liveCpu!, gpu: liveGpu, memory: liveMemory! }
    : null;

  // 获取当前时间（格式随界面语言变化）
  const currentTime = formatDateTime(new Date());

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* 顶部状态栏：时间与按钮在暗色下易被玻璃背景吃掉，文字与描边用亮一档的令牌 */}
      <div className="flex items-center justify-end px-6 py-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-4">
          {loading && (
            <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              {t('common.loading')}
            </span>
          )}
          <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <Clock className="w-4 h-4" />
            <span>{currentTime}</span>
          </div>
          {/* 一键释放内存：操作入口集中在工具栏，信息卡片只负责展示 */}
          <MemoryReleaseButton />
          <button
            onClick={refresh}
            className="flex items-center gap-2 rounded-xl transition-all hover:opacity-80 px-3.5 py-1.5 text-[13px] text-[var(--color-text-primary)] bg-[var(--color-bg-input)] border border-[var(--color-border-light)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t('common.refresh')}
          </button>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="mx-8 mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
          <p className="text-sm text-red-400">{error || t('home.loadFailed')}</p>
        </div>
      )}

      {/* 主内容区域 */}
      <div className="flex-1 overflow-auto p-3 px-4">
        {/* 外层：左概览 + 右详情两列等高（minHeight 100% + 行拉伸）；
            内容超出视口时 min-content 兑底并滚动，设备数量变化不会破坏布局 */}
        <div className="grid grid-cols-[280px_1fr] gap-3" style={{ minHeight: '100%' }}>
          {/* 左侧：硬件概览 */}
          <div>
            <HardwareOverviewSection data={liveOverview} />
          </div>

          {/* 右侧：详细信息卡片列（三行：CPU/GPU、内存/磁盘均分剩余高度，网络整行自适应；
              min-content 兑底保证小窗口/多设备时不挤压内容，超出则滚动） */}
          <div
            className="grid gap-3"
            style={{ gridTemplateRows: 'minmax(min-content, 1fr) minmax(min-content, 1fr) minmax(min-content, 1fr)' }}
          >
            {/* 行 1：CPU 和 GPU 卡片（等高） */}
            <div className="grid grid-cols-2 gap-3">
              {overview ? (
                <>
                  <CpuCard cpu={liveCpu!} usageHistory={cpuHistory} />
                  <GpuCard gpu={liveGpu} usageHistory={gpuHistory} />
                </>
              ) : (
                <>
                  <div className="card p-5 animate-pulse">
                    <div className="h-48 bg-gray-700/50 rounded-lg"></div>
                  </div>
                  <div className="card p-5 animate-pulse">
                    <div className="h-48 bg-gray-700/50 rounded-lg"></div>
                  </div>
                </>
              )}
            </div>

            {/* 行 2：内存、磁盘卡片（等高） */}
            <div className="grid grid-cols-2 gap-3">
              {overview ? (
                <>
                  <MemoryCard memory={liveMemory!} />
                  <DiskCard
                    disks={overview.disks}
                    readRate={realtime?.disk_read_rate ?? null}
                    writeRate={realtime?.disk_write_rate ?? null}
                  />
                </>
              ) : (
                <>
                  <div className="card p-5 animate-pulse">
                    <div className="h-40 bg-gray-700/50 rounded-lg"></div>
                  </div>
                  <div className="card p-5 animate-pulse">
                    <div className="h-40 bg-gray-700/50 rounded-lg"></div>
                  </div>
                </>
              )}
            </div>

            {/* 行 3：网络卡片 - 整行 */}
            {overview ? (
              <NetworkCard network={realtime?.network ?? overview.network} />
            ) : (
              <div className="card p-5 animate-pulse">
                <div className="h-40 bg-gray-700/50 rounded-lg"></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
