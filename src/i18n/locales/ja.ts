/**
 * 日本語の文言
 * 表記は「です・ます」を基本にし、UI ラベルは体言止めで簡潔に統一する
 */

import type { MessageTree } from '../types';
import type { zhCN } from './zh-CN';

export const ja: MessageTree<typeof zhCN> = {
  app: {
    title: 'NanoStat ハードウェアモニター',
  },

  nav: {
    hardware: 'ハードウェア',
    monitor: 'ゲーム内モニター',
    about: 'このアプリについて',
  },

  titlebar: {
    expandSidebar: 'サイドバーを展開',
    collapseSidebar: 'サイドバーを折りたたむ',
    theme: (p: Record<string, string | number>) => `テーマ：${p.name}（クリックで切り替え）`,
    themeDark: 'ダーク',
    themeLight: 'ライト',
    themeSystem: 'システム',
    settings: '設定',
    minimize: '最小化',
    maximize: '最大化',
    restore: '元に戻す',
    close: '閉じる',
  },

  sidebar: {
    expand: 'クリックで展開',
    exit: 'アプリを終了',
  },

  common: {
    refresh: '更新',
    loading: '読み込み中...',
    done: '完了',
    cancel: 'キャンセル',
    close: '閉じる',
    copy: 'コピー',
    copied: 'コピーしました',
  },

  home: {
    release: 'メモリを解放',
    releasing: '解放中...',
    releaseTitle: 'システムキャッシュを整理し、アイドル状態のプログラムのメモリを回収します',
    released: (p: Record<string, string | number>) => `${p.gb} GB 解放しました ✓`,
    releasedNothing: '実行しましたが、回収できるメモリはありませんでした',
    limited: (p: Record<string, string | number>) => `制限あり：${p.reason}`,
    failed: (p: Record<string, string | number>) => `失敗：${p.reason}`,
    adminHint: '管理者として実行すると、より多く解放できます',
    loadFailed: 'ハードウェア情報を取得できませんでした',
  },

  overview: {
    title: 'ハードウェア概要',
    copyTitle: 'ハードウェア情報をコピー',
    cpu: 'CPU',
    gpu: 'GPU',
    memory: 'メモリ',
    storage: 'ストレージ',
    display: 'ディスプレイ',
    primaryDisplay: 'メインディスプレイ',
    cores: 'コア数',
    threads: 'スレッド数',
    frequency: '周波数',
    usage: '使用率',
    vram: 'VRAM',
    vramUsed: (p: Record<string, string | number>) => `（${p.percent}% 使用中）`,
    bus: 'バス',
    driver: 'ドライバー',
    used: '使用中',
    available: '空き',
    capacity: '容量',
    resolution: '解像度',
    refreshRate: 'リフレッシュレート',
    expand: 'さらに表示',
  },

  cpu: {
    title: 'CPU',
    usage: '使用率',
    temp: '温度',
    cores: 'コア数',
    threads: 'スレッド数',
    frequency: '周波数',
    driverHint:
      '{driver} をインストール（管理者権限が必要）してアプリを再起動すると、CPU 温度を読み取れます',
  },

  gpu: {
    title: 'GPU',
    none: '利用可能な GPU が見つかりません',
    noneDetail: 'グラフィックスカードが見つかりません。ドライバーが正しくインストールされているか確認してください',
    usage: '使用率',
    vram: 'VRAM',
    vramValue: (p: Record<string, string | number>) => `${p.used} / ${p.total} GB（${p.percent}%）`,
    temp: '温度',
    power: '消費電力',
    coreClock: 'コアクロック',
    bus: 'バス',
  },

  memory: {
    title: 'メモリ',
    usage: '使用率',
    used: '使用中',
    available: '空き',
    commit: 'コミットメモリ',
    autoRelease: '自動解放',
    autoFreed: (p: Record<string, string | number>) => `${p.gb} GB 解放`,
    autoNone: '解放できませんでした',
    autoNever: '未実行',
    commitTooltip: (p: Record<string, string | number>) =>
      `コミットメモリ（タスクマネージャーの「コミット済み」）：すべてのプログラムがシステムに要求したメモリの合計です。現在 ${p.used}G、` +
      `${p.limitExplain}。物理メモリが足りないときは、超えた分がページファイルに置かれます。` +
      `ゲームの実行中にこの値が上がり続ける場合はメモリリークの兆候です（周回ごとに増え続け、上限に近づくとカクつきやエラー、最悪の場合はクラッシュします）。ゲームを再起動するとリセットされます。`,
    limitByPagefile: (p: Record<string, string | number>) =>
      `上限 ${p.limit}G = 物理メモリ ${p.ram}G + ページファイル約 ${p.pagefile}G`,
    limitNoPagefile: '上限は物理メモリとほぼ同じです（ページファイルが無効か極端に小さい状態）',
    autoTipOn:
      '自動メモリ解放の直近の実行記録です。使用率が設定のしきい値に達すると自動で実行されます（クールダウン 10 分）。正常に完了しました。',
    autoTipAdmin:
      '自動メモリ解放の直近の実行記録です。使用率が設定のしきい値に達すると自動で実行されます（クールダウン 10 分）。今回スタンバイリストを解放できませんでした。管理者として実行すると完全に解放できます。',
    autoTipOff:
      '「自動メモリ解放」を有効にすると、使用率が設定のしきい値に達したときに自動で実行されます（クールダウン 10 分）。今回の起動ではまだ実行されていません。',
  },

  disk: {
    title: 'ストレージ',
    count: (p: Record<string, string | number>) => `${p.count} 台のドライブ`,
    read: '読み取り',
    write: '書き込み',
  },

  network: {
    title: 'ネットワーク',
    count: (p: Record<string, string | number>) => `${p.count} 個のインターフェース`,
    download: '受信',
    upload: '送信',
    total: (p: Record<string, string | number>) => `合計: ${p.value}`,
  },

  panel: {
    cpu: 'CPU',
    gpu: 'GPU',
    cpuTemp: 'CPU温度',
    gpuTemp: 'GPU温度',
    memory: 'メモリ',
    network: 'ネットワーク',
    fps: 'FPS',
    fpsLow: '1% Low',
    vram: 'VRAM',
    disk: 'ディスク',
    cpuFreq: 'CPUクロック',
    gpuFreq: 'GPUクロック',
    gpuPower: 'GPU電力',
  },

  monitor: {
    title: 'ゲーム内モニター',
    subtitle: 'ゲーム画面にハードウェアのパフォーマンスをリアルタイムで表示します',
    preview: 'モニターパネルのプレビュー',
    refreshPreview: 'プレビューを更新',
    refreshPreviewTitle: 'プレビュー設定を再読み込み',
    screenArea: 'ゲーム画面領域',
    currentConfig: '現在の設定',
    status: 'モニター状態',
    enabled: '有効',
    disabled: '無効',
    position: 'パネル位置',
    interval: '更新間隔',
    opacity: '背景の透明度',
    fontSize: '文字サイズ',
    items: '表示項目',
    helpTitle: '設定を変更するには？',
    helpBody:
      'タイトルバー右側の「設定」ボタンから、パネル位置・表示項目・更新間隔・透明度・文字サイズを変更できます。変更はオーバーレイにすぐ反映されます。',
    intervalValue: (p: Record<string, string | number>) => (p.ms === 500 ? '500ms' : `${p.sec}秒`),
  },

  position: {
    TopLeft: '左上',
    TopCenter: '上部中央',
    TopRight: '右上',
    LeftCenter: '左中央',
    RightCenter: '右中央',
    BottomLeft: '左下',
    BottomCenter: '下部中央',
    BottomRight: '右下',
  },

  settings: {
    title: '設定',
    done: '完了',
    overlay: {
      title: 'ゲーム内オーバーレイ',
      desc: 'ゲーム画面にハードウェアモニターを表示します。画面端または四隅に配置できます',
      position: 'パネル位置',
      items: '表示項目',
      interval: '更新間隔',
      intervalHint: 'オーバーレイとダッシュボードの更新頻度です。短いほどリアルタイム性が上がりますが、負荷も少し増えます',
      opacity: '背景の透明度',
      opacityHint: 'パネルの背景のみを調整します。文字と数値ははっきり表示されます',
      fontSize: 'パネルの文字サイズ',
      fontSizeHint: 'オーバーレイ内の指標の文字サイズ（10〜20px）。ウィンドウサイズも自動で調整されます',
    },
    memory: {
      title: 'メモリ解放',
      desc: 'システムキャッシュとアイドルプロセスのメモリをワンクリックで解放します。メモリ不足時に自動実行することもできます',
      threshold: '実行しきい値',
      thresholdHint:
        'メモリ使用率がこの値に達すると自動で解放します（ダッシュボードと同じ数値、クールダウン 10 分）。ハードウェア情報ページのメモリカードから手動で解放することもできます',
    },
    floatball: {
      title: 'デスクトップボール',
      desc: 'デスクトップに常駐する液体メモリボールです。使用率をリアルタイムで表示し、クリックで解放します',
      top: '常に最前面',
      topHint: 'ボールをすべてのウィンドウより前面に保ちます。オフにすると全画面アプリに隠れます',
      size: 'ボールのサイズ',
      sizeHint: 'ボールの直径（64〜160px）。数値と液体はサイズに合わせて拡大縮小され、すぐに反映されます',
    },
    language: {
      title: '言語',
      desc: '表示言語です。切り替えるとすぐに反映されます',
    },
  },

  item: {
    cpu: 'CPU 使用率',
    cpu_temp: 'CPU 温度',
    gpu: 'GPU 使用率',
    gpu_temp: 'GPU 温度',
    memory: 'メモリ使用率',
    network: 'ネットワーク速度',
    fps: 'フレームレート (FPS)',
    fps_1pct: '1% Low フレームレート',
    vram: 'VRAM 使用量',
    disk: 'ディスクの読み書き',
    cpu_freq: 'CPU クロック',
    gpu_freq: 'GPU クロック',
    gpu_power: 'GPU 消費電力',
  },

  interval: {
    ms500: '500ms',
    s1: '1秒',
    s2: '2秒',
    s5: '5秒',
  },

  about: {
    desc1:
      'NanoStat は軽量な Windows 向けハードウェアモニターです。デスクトップで CPU・GPU・メモリ・ディスク・ネットワークの状態を確認できるほか、ゲーム内にカスタマイズ可能なオーバーレイを表示して、使用率・温度・通信速度・FPS をリアルタイムに確認できます。',
    desc2:
      'ヒント：温度・消費電力・FPS の一部はハードウェア、ドライバー、システム権限に依存します。N/A と表示される場合は、更新するか関連するドライバーを確認してください。',
    version: '現在のバージョン',
    updated: '最終更新',
    license: 'ライセンス',
    reading: '読み込み中...',
    updateTitle: 'バージョン更新',
    updateDesc:
      '手動で新しいバージョンを確認し、見つかればそのままダウンロードしてインストールできます。起動時にも一度自動で確認します。',
    developer: '開発者',
    githubDesc: '機能提案・不具合報告・ソースコード',
    email: 'メール',
    emailDesc: '個別のご意見、提携のご相談など',
    bilibili: 'Bilibili · Evanのピクセル空間',
    bilibiliDesc: '更新情報・チュートリアル・デモ',
    douyin: '抖音 · Evanのピクセル空間',
    douyinDesc: '更新情報・チュートリアル・デモ',
    donate: '作者を支援',
    donateDesc:
      'このプロジェクトがお役に立てば、作者にコーヒーを一杯おごってください ☕ 任意です。ご支援ありがとうございます！',
    donateTip: (p: Record<string, string | number>) => `${p.channel}でスキャンしてご支援いただけます 🎉`,
    enlarge: (p: Record<string, string | number>) => `${p.channel}を拡大表示`,
    wechat: 'WeChat',
    alipay: 'Alipay',
    copyright: (p: Record<string, string | number>) => `Copyright © ${p.year} NanoStat. All rights reserved.`,
  },

  update: {
    check: 'アップデートを確認',
    checking: '確認中...',
    latest: '最新バージョンです ✓',
    failed: 'アップデートの確認に失敗しました。しばらくしてからお試しください',
    portableTitle: 'ポータブル版の手動ダウンロード',
    newVersion: '新しいバージョンがあります',
    portableNotice: 'ポータブル版は自動更新に対応していません',
    portableDesc: '以下のいずれかから最新版をダウンロードし、ファイルを置き換えてください',
    githubDesc: '公式リリース · インストーラーとポータブル版',
    pan: 'Quark ドライブ',
    panDesc: '中国本土向けのミラー · ログイン不要',
    newVer: '新しいバージョン',
    currentVer: '現在のバージョン',
    changelog: '変更履歴を見る',
    tip: '最新版への更新をおすすめします。更新パッケージは署名済みで安全です',
    later: '後で',
    install: '今すぐ更新',
    downloading: 'ダウンロード中...',
  },

  exit: {
    title: 'アプリを終了',
    body: 'NanoStat を終了しますか？再度開くにはアプリを起動し直す必要があります。',
    confirm: '終了',
  },

  floatball: {
    hint: 'クリックでメモリ解放',
    releasing: '解放中',
    limited: '制限あり',
    admin: '管理者権限',
    failed: '失敗',
    none: '解放なし',
  },

  error: {
    memclean: {
      ntdll: 'ntdll.dll の読み込みに失敗しました',
      missing: 'メモリ解放インターフェースが見つかりません',
      denied: 'システムがメモリ解放要求を拒否しました',
    },
  },

  text: {
    header: '=== ハードウェア情報 ===',
    cpu: '【CPU】',
    gpu: '【GPU】',
    memory: '【メモリ】',
    storage: '【ストレージ】',
    display: '【ディスプレイ】',
    model: '型番',
    coreThread: (p: Record<string, string | number>) => `${p.cores}コア / ${p.threads}スレッド`,
    frequency: '周波数',
    usage: '使用率',
    vram: 'VRAM',
    driverVersion: 'ドライバーバージョン',
    type: '種類',
    capacity: '容量',
    used: '使用中',
    available: '空き',
    resolution: '解像度',
    refreshRate: 'リフレッシュレート',
  },
};
