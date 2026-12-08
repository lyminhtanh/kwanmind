import type { CSSProperties, ReactNode } from "react";
import type { StudioStrings } from "./strings";
import { IconPicker } from "./IconPicker";
import type { TopicIconId } from "@/lib/topic-icon-paths";

export interface AsideRow {
  id: number;
  text: string;
  level: number;
  depth: number;
  active: boolean;
}

interface Props {
  t: StudioStrings;
  className?: string;
  style?: CSSProperties;
  crumbs: string[];
  selectedLevel: number;
  selectedIsRoot: boolean;
  parentLevel: number;
  definition: string;
  curLang: string;
  langs: string[];
  rows: AsideRow[];
  onLevelChange: (level: number) => void;
  onDefinitionFocus: () => void;
  onDefinitionBlur: () => void;
  onDefinitionChange: (value: string) => void;
  onDefinitionKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onLangChange: (lang: string) => void;
  onJump: (id: number) => void;
  onClose: () => void;
  locked?: boolean;
  iconValue?: TopicIconId | null;
  iconLabels?: Record<TopicIconId, string>;
  onPickIcon?: (id: TopicIconId) => void;
  onRemoveIcon?: () => void;
  resizeHandle?: ReactNode;
  sheetHandle?: ReactNode;
}

export function NotePanel({
  t,
  className = "",
  style,
  crumbs,
  selectedLevel,
  selectedIsRoot,
  parentLevel,
  definition,
  curLang,
  langs,
  rows,
  onLevelChange,
  onDefinitionFocus,
  onDefinitionBlur,
  onDefinitionChange,
  onDefinitionKeyDown,
  onLangChange,
  onJump,
  onClose,
  locked = false,
  iconValue = null,
  iconLabels,
  onPickIcon,
  onRemoveIcon,
  resizeHandle,
  sheetHandle,
}: Props) {
  return (
    <aside aria-label={t.outlineAside} className={className} style={style}>
      {resizeHandle}
      <div className="km-railhead">
        <div className="km-lb km-railcrumbs">{crumbs.join(" › ")}</div>
        <div className="km-gripwrap">{sheetHandle}</div>
        <button
          type="button"
          className="km-railclose"
          aria-label={t.closeRail}
          title={t.closeRail}
          onClick={onClose}
        >
          <span aria-hidden="true">{"×"}</span>
        </button>
      </div>
      <div className="km-note">
        <label className="km-lb">
          {t.level}{" "}
          <select
            aria-label={t.levelSelectLabel}
            title={t.levelSelectLabel}
            value={selectedLevel}
            disabled={selectedIsRoot || locked}
            onChange={(e) => onLevelChange(Number(e.target.value))}
          >
            {[1, 2, 3].map((value) => (
              <option key={value} value={value} disabled={value < parentLevel}>
                {value}
              </option>
            ))}
          </select>
        </label>
        {iconLabels && onPickIcon && onRemoveIcon && !selectedIsRoot ? (
          <div style={{ marginTop: 10 }}>
            <IconPicker
              labels={iconLabels}
              value={iconValue}
              noneLabel={t.clearIcon}
              onPick={onPickIcon}
              onRemove={onRemoveIcon}
            />
          </div>
        ) : null}
        <label className="km-lb" style={{ display: "block", marginTop: 8 }}>
          {t.definition} ({curLang.toUpperCase()})
        </label>
        <textarea
          readOnly={locked}
          rows={2}
          value={definition}
          placeholder={`${t.definition} (${curLang})`}
          onFocus={onDefinitionFocus}
          onBlur={onDefinitionBlur}
          onChange={(e) => onDefinitionChange(e.target.value)}
          onKeyDown={onDefinitionKeyDown}
        />
        {langs.length > 1 ? (
          <div className="km-seg" role="group" aria-label={t.languageGroup} style={{ marginTop: 10 }}>
            {langs.map((lang) => (
              <button
                key={lang}
                className={curLang === lang ? "on" : ""}
                onClick={() => onLangChange(lang)}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="km-lb" style={{ marginTop: 16 }}>
        {t.outlineAside}
      </div>
      <div>
        {rows.map((row) => (
          <div
            key={row.id}
            className={`km-outline-item ${row.active ? "on" : ""}`}
            aria-label={`${row.text} (${t.level} ${row.level})`}
            style={{ paddingLeft: 10 + row.depth * 12 }}
            onClick={() => onJump(row.id)}
          >
            <span>{row.text}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
