import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';

// Tooling-local tokens (this project never imports the app bundle).
// Subtitle lives in the right panel only, outside the app region (ADR 0114).
export const TOKENS = {
  bg: '#111312',
  surface: '#191C1B',
  ink: '#F4F5F4',
  primary: '#6EE7CF',
  captionBg: 'rgba(11, 11, 11, 0.78)',
  captionInk: '#FFFFFF',
  highlight: '#6EE7CF',
};

// Layout (ADR 0114): canvas 1920x1080. App region is the left
// pillarbox (499px wide = 390/844 * 1080, full height, contain). Subtitle
// lives in the right panel ONLY => subtitle rect ∩ app rect = empty.
export const APP_W = 499;
export const CANVAS_W = 1920;
export const CANVAS_H = 1080;

export type Highlight = {x: number; y: number; width: number; height: number} | null;

export type SceneProp = {
  id: string;
  kind: 'ui_capture' | 'overlay' | 'title';
  narration_vi: string;
  overlay_text: string | null;
  durationInFrames: number;
  from: number;
  clip: string | null;
  audio: string | null;
  highlight: Highlight;
  highlightFromFrames?: number;
  callout?: string | null;
  push_in?: boolean;
};

export type GuideProps = {
  scenes: SceneProp[];
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
};

const CAPTION_FONT_SIZE = 44; // >=36px at 1920 wide, max 2 lines in right panel

const SceneView: React.FC<{scene: SceneProp}> = ({scene}) => {
  const frame = useCurrentFrame();
  const scale = scene.push_in
    ? interpolate(frame, [0, Math.max(1, scene.durationInFrames)], [1, 1.05], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  const origin = scene.highlight
    ? `${scene.highlight.x + scene.highlight.width / 2}px ${scene.highlight.y + scene.highlight.height / 2}px`
    : 'center';
  if (!scene.clip) {
    // Title scene: full-canvas exception (no app present).
    return (
      <AbsoluteFill style={{backgroundColor: TOKENS.surface, alignItems: 'center', justifyContent: 'center', padding: 96}}>
        <div style={{color: TOKENS.primary, fontFamily: 'sans-serif', fontSize: 96, fontWeight: 700, textAlign: 'center', lineHeight: 1.25}}>
          {scene.overlay_text ?? scene.narration_vi}
        </div>
        {scene.callout ? (
          <div style={{position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', backgroundColor: TOKENS.primary, borderRadius: 999, padding: '16px 32px'}}>
            <div style={{color: '#0B0B0B', fontFamily: 'sans-serif', fontSize: 40, fontWeight: 700}}>{scene.callout}</div>
          </div>
        ) : null}
        {scene.audio ? <Audio src={staticFile(scene.audio)} /> : null}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{backgroundColor: TOKENS.bg, flexDirection: 'row'}}>
      <div style={{position: 'relative', width: APP_W, height: CANVAS_H, overflow: 'hidden', flexShrink: 0, backgroundColor: '#000'}}>
        <div style={{width: '100%', height: '100%', transform: `scale(${scale})`, transformOrigin: origin}}>
          <OffthreadVideo src={staticFile(scene.clip)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
        </div>
        {scene.highlight && frame >= (scene.highlightFromFrames ?? 0) ? (() => {
          const hf = scene.highlightFromFrames ?? 0;
          const pressed = frame >= hf + 24 && frame < hf + 36;
          return (
            <div style={{position: 'absolute', left: scene.highlight.x, top: scene.highlight.y, width: scene.highlight.width, height: scene.highlight.height, border: `6px solid ${TOKENS.highlight}`, borderRadius: 18, backgroundColor: pressed ? 'rgba(110,231,207,0.35)' : 'transparent', transform: pressed ? 'scale(0.96)' : 'scale(1)', boxShadow: '0 0 0 4px rgba(110,231,207,0.35)'}} />
          );
        })() : null}
      </div>
      <div style={{flex: 1, position: 'relative', backgroundColor: TOKENS.surface}}>
        {scene.narration_vi ? (
          <div style={{position: 'absolute', left: 48, right: 48, bottom: 64, backgroundColor: TOKENS.captionBg, borderRadius: 18, padding: '24px 32px'}}>
            <div style={{color: TOKENS.captionInk, fontFamily: 'sans-serif', fontSize: CAPTION_FONT_SIZE, fontWeight: 600, lineHeight: 1.3, textAlign: 'left', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'}}>
              {scene.narration_vi}
            </div>
          </div>
        ) : null}
      </div>
      {scene.audio ? (
        <Sequence from={scene.clip ? Math.max(0, (scene.highlightFromFrames ?? 0) - 15) : 0}>
          <Audio src={staticFile(scene.audio)} />
        </Sequence>
      ) : null}
      {scene.callout ? (
        <div style={{position: 'absolute', top: 64, left: APP_W + 48, right: 48, backgroundColor: TOKENS.primary, borderRadius: 18, padding: '20px 28px'}}>
          <div style={{color: '#0B0B0B', fontFamily: 'sans-serif', fontSize: 40, fontWeight: 700, lineHeight: 1.25}}>{scene.callout}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const CtaBanner: React.FC<{scene: SceneProp}> = ({scene}) => {
  const frame = useCurrentFrame();
  const remain = scene.durationInFrames - frame;
  if (scene.id !== 's5-saved' || remain > 90 || remain < 0) return null;
  return (
    <div style={{position: 'absolute', left: APP_W + 48, right: 48, top: '38%', backgroundColor: TOKENS.primary, borderRadius: 20, padding: '28px 32px'}}>
      <div style={{color: '#0B0B0B', fontFamily: 'sans-serif', fontSize: 46, fontWeight: 800, lineHeight: 1.3, textAlign: 'center'}}>Mở Kwanmind — tạo Bản đồ đầu tiên của bạn ngay!</div>
    </div>
  );
};

export const GuideVideo: React.FC<GuideProps> = ({scenes}) => (
  <AbsoluteFill>
    {scenes.map((scene) => (
      <Sequence key={scene.id} from={scene.from} durationInFrames={scene.durationInFrames}>
        <SceneView scene={scene} />
        <CtaBanner scene={scene} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="GuideVideo"
      component={GuideVideo}
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{scenes: [], durationInFrames: 900, fps: 30, width: 1920, height: 1080} satisfies GuideProps}
      calculateMetadata={({props}) => ({
        durationInFrames: Math.max(1, props.durationInFrames || 900),
        fps: props.fps || 30,
        width: props.width || 1920,
        height: props.height || 1080,
      })}
    />
  </>
);
