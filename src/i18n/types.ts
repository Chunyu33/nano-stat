/**
 * 多语言类型定义
 *
 * 以简体中文文案树为结构基准：其余语言用 MessageTree 约束，
 * 少一个 key、多一个 key 或类型不符都会在编译期报错，避免漏翻。
 */

import type { zhCN } from './locales/zh-CN';

/** 支持的语言 */
export type Lang = 'zh-CN' | 'zh-TW' | 'en' | 'ja';

/** 单条文案：普通字符串用 {name} 占位；需要复数或拼接的用函数 */
export type Message = string | ((params: Record<string, string | number>) => string);

/**
 * 把基准文案树映射为同结构类型
 * 函数型文案保留原签名（复数规则按语言各自实现），字符串统一为 string
 */
export type MessageTree<T> = {
  [K in keyof T]: T[K] extends (...args: never[]) => string
    ? T[K]
    : T[K] extends object
      ? MessageTree<T[K]>
      : string;
};

/** 递归收集所有叶子节点的点号路径，用于 t() 的 key 类型约束 */
export type KeyPath<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Message
    ? `${Prefix}${K}`
    : T[K] extends object
      ? KeyPath<T[K], `${Prefix}${K}.`>
      : never;
}[keyof T & string];

/** 全部可用文案 key（从简中树推导，改错 key 编译期就报） */
export type MessageKey = KeyPath<typeof zhCN>;

/** 文案参数 */
export type MessageParams = Record<string, string | number>;
