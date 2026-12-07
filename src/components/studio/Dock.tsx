import type { StudioStrings } from "./strings";

interface Props {
  t: StudioStrings;
  mini?: boolean;
  undoDisabled: boolean;
  redoDisabled: boolean;
  maxLevel: number;
  onUndo: () => void;
  onRedo: () => void;
  onLevel: (level: number) => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFit: () => void;
  onRoot: () => void;
}

export function Dock({
  t,
  mini = false,
  undoDisabled,
  redoDisabled,
  maxLevel,
  onUndo,
  onRedo,
  onLevel,
  onZoomOut,
  onZoomIn,
  onFit,
  onRoot,
}: Props) {
  return (
    <div className="km-dockw">
      <div className="km-dock" role="toolbar" aria-label="Mind map controls">
        <button aria-label={t.undone} disabled={undoDisabled} onClick={onUndo}>
          ↶
        </button>
        <button aria-label={t.redone} disabled={redoDisabled} onClick={onRedo}>
          ↷
        </button>
        {mini ? null : (
        <div className="km-seg" role="group" aria-label="Detail level">
          <button className={maxLevel === 1 ? "on" : ""} onClick={() => onLevel(1)}>
            {t.short}
          </button>
          <button className={maxLevel === 2 ? "on" : ""} onClick={() => onLevel(2)}>
            {t.details}
          </button>
          <button className={maxLevel === 3 ? "on" : ""} onClick={() => onLevel(3)}>
            {t.full}
          </button>
        </div>
        )}
        <div className="km-seg" role="group" aria-label="Zoom">
          <button aria-label="Zoom out" onClick={onZoomOut}>
            −
          </button>
          <button onClick={onFit}>{t.fit}</button>
          <button aria-label="Zoom in" onClick={onZoomIn}>
            ＋
          </button>
        </div>
        <button onClick={onRoot}>{t.rootBtn}</button>
      </div>
    </div>
  );
}
