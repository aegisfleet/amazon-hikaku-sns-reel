import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT_FAMILY, WHITE} from '../theme';

/**
 * Visual QA overlay representing Instagram Reels / Threads UI chrome.
 * Use with SafeZoneDaily / SafeZoneWeekly Stills to verify no critical text
 * or illustration collides with platform buttons or captions.
 */
export const SafeZoneOverlay: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', fontFamily: FONT_FAMILY}}>
    {/* Top status bar / Reels header (~150px) */}
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: 150,
        backgroundColor: 'rgba(232, 49, 60, 0.22)',
        borderBottom: '3px dashed rgba(232, 49, 60, 0.85)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingBottom: 10,
        color: WHITE,
        fontWeight: 800,
        fontSize: 24,
        textShadow: '0 2px 6px rgba(0,0,0,0.8)',
      }}
    >
      IG / Threads 上部UI (y=0..150)
    </div>

    {/* Right-side action buttons (like / comment / share / save, x=910..1080) */}
    <div
      style={{
        position: 'absolute',
        right: 0,
        top: 920,
        width: 170,
        height: 640,
        backgroundColor: 'rgba(232, 49, 60, 0.22)',
        borderLeft: '3px dashed rgba(232, 49, 60, 0.85)',
        borderTop: '3px dashed rgba(232, 49, 60, 0.85)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '28px 0',
        boxSizing: 'border-box',
        color: WHITE,
        fontWeight: 800,
        fontSize: 20,
        textShadow: '0 2px 6px rgba(0,0,0,0.8)',
      }}
    >
      <div>♥ いいね</div>
      <div>💬 コメント</div>
      <div>✈ シェア</div>
      <div>🔖 保存</div>
      <div>♫ 音源</div>
    </div>

    {/* Bottom account + caption + audio bar (y=1560..1920) */}
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 360,
        backgroundColor: 'rgba(232, 49, 60, 0.22)',
        borderTop: '3px dashed rgba(232, 49, 60, 0.85)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: 14,
        color: WHITE,
        fontWeight: 800,
        fontSize: 24,
        textShadow: '0 2px 6px rgba(0,0,0,0.8)',
      }}
    >
      IG / Threads 下部キャプション・アカウント名 (y=1560..1920)
    </div>
  </AbsoluteFill>
);
