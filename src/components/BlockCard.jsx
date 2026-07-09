import React, { useState } from 'react';
import theme from '../theme';
import { getUsageCount } from '../store/blockStore';

function DuplicateIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden>
      <rect x="4.5" y="4.5" width="7.5" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9.5 4.5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v5A1.5 1.5 0 0 0 3 9.5h1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ReuseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden style={{ flexShrink: 0 }}>
      <path d="M2.5 5.5A4.5 4.5 0 0 1 11 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M9.5 2.5 11 4.5l-2 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 8.5A4.5 4.5 0 0 1 3 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M4.5 11.5 3 9.5l2-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Audience badge — mirrors the Library's amenity audience tags.
const AUDIENCE_BADGE = {
  'rc-club': { label: 'RC Club', bg: '#F1EAFB', color: '#7A4DD0' },
  beach: { label: 'Beach', bg: '#FBF0E4', color: '#C0772A' },
};

function AudienceBadge({ target }) {
  const b = AUDIENCE_BADGE[target];
  if (!b) return null;
  return (
    <span style={{ fontSize: 11, fontWeight: 600, color: b.color, background: b.bg, padding: '3px 9px', borderRadius: theme.radius.pill, letterSpacing: 0.2 }}>
      {b.label}
    </span>
  );
}

// "Used in N templates" — the visible promise of the content-block model.
export function UsagePill({ count }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: 11.5,
        fontWeight: 600,
        color: count > 0 ? theme.color.primary : theme.color.textSubtle,
        background: count > 0 ? theme.color.aiBlueBg : '#F4F4F4',
        padding: '3px 9px',
        borderRadius: theme.radius.pill,
      }}
    >
      <ReuseIcon /> Used in {count} {count === 1 ? 'template' : 'templates'}
    </span>
  );
}

function BlockThumb({ block }) {
  const v = block.values;
  if (block.componentId === 'body-copy') {
    return (
      <div style={{ height: 120, padding: '16px 18px', background: '#FBFBFB', borderBottom: `1px solid ${theme.color.borderSoft}`, overflow: 'hidden' }}>
        <div style={{ fontSize: 11.5, lineHeight: 1.6, color: '#5A5A5A', whiteSpace: 'pre-wrap', display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {v.text}
        </div>
      </div>
    );
  }
  return (
    <div style={{ height: 120, overflow: 'hidden', borderBottom: `1px solid ${theme.color.borderSoft}` }}>
      <img src={v.image} alt={block.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
    </div>
  );
}

export default function BlockCard({ block, onOpen, onDuplicate }) {
  const [hover, setHover] = useState(false);
  const count = getUsageCount(block.id);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onOpen}
      style={{
        position: 'relative',
        background: theme.color.surface,
        border: `1px solid ${theme.color.border}`,
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
        cursor: 'pointer',
        boxShadow: hover ? theme.shadow.cardHover : theme.shadow.card,
        transform: hover ? 'translateY(-2px)' : 'none',
        transition: `box-shadow ${theme.motion.base}, transform ${theme.motion.base}`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {hover && onDuplicate && (
        <button
          onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
          title="Duplicate this block"
          style={{ position: 'absolute', top: 8, right: 8, zIndex: 2, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.96)', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.pill, padding: '6px 11px', fontSize: 12, fontWeight: 600, color: theme.color.text, cursor: 'pointer', boxShadow: theme.shadow.card }}
        >
          <DuplicateIcon /> Duplicate
        </button>
      )}
      <BlockThumb block={block} />
      <div style={{ padding: '13px 15px 15px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: theme.color.text, lineHeight: 1.3 }}>{block.name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <UsagePill count={count} />
          <AudienceBadge target={block.target} />
        </div>
        {block.tags && block.tags.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {block.tags.slice(0, 3).map((tag) => (
              <span key={tag} style={{ fontSize: 11, fontWeight: 500, color: '#5A5A5A', background: '#F0F0F0', padding: '2px 8px', borderRadius: 20 }}>
                {tag}
              </span>
            ))}
            {block.tags.length > 3 && (
              <span style={{ fontSize: 11, color: theme.color.textSubtle }}>+{block.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
