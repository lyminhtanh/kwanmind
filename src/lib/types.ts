// ADR 0097 L3: shared mind-map types, extracted verbatim from ./mindmap.ts.
// Pure types plus the TOPIC_SHAPE_IDS value constant (TopicShape derives from it).
// mindmap.ts re-exports these so existing barrel imports keep working.

import type { TopicIconId } from "./topic-icon-paths.ts";
import type { AttachmentRef, NodeImageRef, TopicInputImage } from "./node-media.ts";
import type { TopicColor } from "./topic-color.ts";
import type { Recurrence } from "./due.ts";

export type LangMap = Record<string, string>;

export const TOPIC_SHAPE_IDS = ["rounded", "rect", "pill"] as const;
export type TopicShape = (typeof TOPIC_SHAPE_IDS)[number];

/** One topic as stored in an imported/exported mind-map file. */
export interface TopicInput {
  t: LangMap;
  d?: LangMap;
  l?: number;
  c?: TopicInput[];
  i?: string;
  u?: string;
  s?: string;
  im?: TopicInputImage;
  at?: TopicInputAttachment[];
  col?: string;
  /** Hạn của Việc (ADR 0045): ngày local YYYY-MM-DD, vắng = không hạn. */
  due?: string;
  /** Lặp của Việc (ADR 0095): vắng = không lặp. Chỉ serialize khi có due + là Việc. */
  rpt?: string;
}

export interface TopicInputAttachment {
  i: string; r: string; k: string; n: string; m: string; b: number; h: string; c?: string;
}

export interface MindmapFile {
  title?: LangMap;
  source?: string;
  langs: string[];
  root: TopicInput;
}

export interface Topic {
  id: number;
  text: LangMap;
  def: LangMap;
  /** Checkbox state: null = no checkbox, false = unfinished, true = done. */
  done: boolean | null;
  parent: number;
  /** Lesson depth 1..3. A topic is never below its parent. */
  level: number;
  /** Biểu tượng preset id (ADR 0010), or null. Never on the root topic. */
  icon: TopicIconId | null;
  /** Liên kết ngoài URL (http/https only), or null. Root may carry one. */
  url?: string | null;
  /** Ảnh đính kèm (ADR 0038): ref tương đối vào media store của thiết bị,
   *  không bao giờ URL ngoài hay base64. null/absent = không ảnh. */
  image?: NodeImageRef | null;
  /** File đính kèm (ADR 0042): metadata only; blob in device media store. */
  attachments?: AttachmentRef[] | null;
  /** Hình dạng (ADR 0034): null/absent = rounded default. Root may carry one. */
  shape?: TopicShape | null;
  /** Nhãn màu (ADR 0042): null/absent = neutral. Root may carry one. */
  color?: TopicColor | null;
  /** Hạn (ADR 0045): local YYYY-MM-DD or null/absent = no due date. Only meaningful on a Việc (done!==null). */
  due?: string | null;
  /** Lặp (ADR 0095): daily/weekly/monthly or null/absent. Chỉ có nghĩa trên Việc có hạn. */
  rpt?: Recurrence | null;
  x: number;
  y: number;
  collapsed: boolean;
}

export interface CrossLink {
  from: number;
  to: number;
}

export interface MapState {
  nodes: Topic[];
  links: CrossLink[];
  langs: string[];
  title: LangMap;
  source: string;
  nextId: number;
}

export type NodeRole = "root" | "branch" | "leaf";

export interface SkippedIcon {
  path: string;
  id: string;
  root: boolean;
}

export interface SkippedShape {
  path: string;
  id: string;
}
export type SkippedTopicColor = SkippedShape;

export interface SkippedExternalLink {
  path: string;
  url: string;
}

export interface SkippedImage { path: string; ref: string }
