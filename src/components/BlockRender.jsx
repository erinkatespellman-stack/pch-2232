import React, { useRef, useEffect } from 'react';
import theme from '../theme';
import { TEMPLATE_KIND } from '../content/blocks';

// Faithful Ritz-Carlton email palette (mirrors EmailPreview).
const INK = '#1C1C1C';
const PANEL = '#E9F1FA';

const darkCta = {
  display: 'inline-block',
  background: INK,
  color: '#FFFFFF',
  padding: '8px 16px',
  textDecoration: 'none',
  fontSize: 10,
  fontWeight: 500,
  letterSpacing: 1.2,
  textTransform: 'uppercase',
  border: 'none',
  cursor: 'default',
  fontFamily: theme.font.email,
};

// ──────── Per-component block views ────────

export function HeroBlockView({ block, height = 150 }) {
  const v = block.values;
  return (
    <div style={{ position: 'relative', overflow: 'hidden', height, fontFamily: theme.font.email }}>
      <img src={v.image} alt={v.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.46) 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, color: '#FFFFFF', textAlign: 'center', padding: '0 18px' }}>
        <div style={{ fontSize: 8.5, letterSpacing: 2.4, fontWeight: 500, opacity: 0.92, textTransform: 'uppercase' }}>{v.eyebrow}</div>
        <div style={{ fontFamily: theme.font.serifDisplay, fontSize: 18, fontWeight: 600, marginTop: 6, lineHeight: 1.25 }}>{v.title}</div>
      </div>
    </div>
  );
}

export function BodyBlockView({ block, clamp }) {
  const v = block.values;
  return (
    <div style={{ padding: '20px 9%', fontFamily: theme.font.email }}>
      <div
        style={{
          fontSize: 12.5,
          lineHeight: 1.8,
          color: INK,
          whiteSpace: 'pre-wrap',
          textAlign: 'center',
          ...(clamp
            ? { display: '-webkit-box', WebkitLineClamp: clamp, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
            : {}),
        }}
      >
        {v.text}
      </div>
    </div>
  );
}

export function AmenityBlockView({ block, imageHeight = 110 }) {
  const v = block.values;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'center', fontFamily: theme.font.email }}>
      <div style={{ width: '100%', height: imageHeight, overflow: 'hidden', background: '#2F4A5A' }}>
        {v.image && <img src={v.image} alt={v.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
      </div>
      <div style={{ fontFamily: theme.font.serifDisplay, fontSize: 15, fontWeight: 600, color: INK, margin: '12px 0 7px', lineHeight: 1.3 }}>
        {v.title}
      </div>
      <div style={{ fontSize: 12, lineHeight: 1.6, color: '#5A5A5A', marginBottom: 13 }}>{v.description}</div>
      <span style={{ ...darkCta, alignSelf: 'center' }}>{v.ctaLabel || 'Learn More'}</span>
    </div>
  );
}

// Full-bleed variant for on-screen channels (in-room entertainment): image
// fills the frame, title/description/CTA sit on a bottom gradient overlay.
export function AmenityBlockViewOverlay({ block, height = 220 }) {
  const v = block.values;
  return (
    <div style={{ position: 'relative', width: '100%', height, overflow: 'hidden', fontFamily: theme.font.email, background: '#000' }}>
      {v.image && <img src={v.image} alt={v.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 38%, rgba(0,0,0,0.78) 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '18px 22px 20px', textAlign: 'center' }}>
        <div style={{ fontFamily: theme.font.serifDisplay, fontSize: 19, fontWeight: 600, color: '#FFFFFF', marginBottom: 6, lineHeight: 1.25 }}>
          {v.title}
        </div>
        <div style={{ fontSize: 12.5, lineHeight: 1.55, color: 'rgba(255,255,255,0.9)', marginBottom: 14, maxWidth: 360, marginLeft: 'auto', marginRight: 'auto' }}>
          {v.description}
        </div>
        <span style={{ display: 'inline-block', border: '1px solid rgba(255,255,255,0.85)', color: '#FFFFFF', padding: '8px 20px', fontSize: 10, fontWeight: 600, letterSpacing: 1.4, textTransform: 'uppercase' }}>
          {v.ctaLabel || 'Learn More'}
        </span>
      </div>
    </div>
  );
}

export function ImageBlockView({ block, height = 170 }) {
  const v = block.values;
  return (
    <figure style={{ margin: 0, fontFamily: theme.font.email }}>
      <div style={{ width: '100%', height, overflow: 'hidden', background: '#E9E9E9' }}>
        {v.image && <img src={v.image} alt={v.alt || v.caption || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
      </div>
      {v.caption && (
        <figcaption style={{ fontSize: 11.5, fontStyle: 'italic', color: '#6A6A6A', textAlign: 'center', padding: '8px 12px 2px' }}>
          {v.caption}
        </figcaption>
      )}
    </figure>
  );
}

// Dispatcher: render any block by its component type.
export function BlockView({ block, ...rest }) {
  if (!block) return null;
  switch (block.componentId) {
    case 'hero':
      return <HeroBlockView block={block} {...rest} />;
    case 'body-copy':
      return <BodyBlockView block={block} {...rest} />;
    case 'amenity':
      return <AmenityBlockView block={block} {...rest} />;
    case 'image':
      return <ImageBlockView block={block} {...rest} />;
    default:
      return null;
  }
}

// ──────── Mini template preview (the propagation surface) ────────
//
// Renders a resolved template version compactly, highlighting the block the
// editor is currently changing. Because it reads resolved blocks from the
// store, editing the block updates every mini-preview live.

function KindBadge({ kind }) {
  const k = TEMPLATE_KIND[kind] || TEMPLATE_KIND.email;
  return (
    <span style={{ fontSize: 10.5, fontWeight: 700, color: k.color, background: k.tint, padding: '2px 8px', borderRadius: theme.radius.pill, letterSpacing: 0.3, whiteSpace: 'nowrap', flexShrink: 0 }}>
      {k.label}
    </span>
  );
}

export function MiniTemplate({ version, templateName, versionName, kind, highlightId }) {
  const scrollRef = useRef(null);
  const highlightRef = useRef(null);

  const highlightedBlock = version ? version.blocks.find((b) => b.id === highlightId) : null;
  const valueSnapshot = highlightedBlock ? JSON.stringify(highlightedBlock.values) : null;

  useEffect(() => {
    if (highlightRef.current && scrollRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueSnapshot]);

  if (!version) return null;
  const heroes = version.blocks.filter((b) => b.componentId === 'hero');
  const images = version.blocks.filter((b) => b.componentId === 'image');
  const bodies = version.blocks.filter((b) => b.componentId === 'body-copy');
  const amenities = version.blocks.filter((b) => b.componentId === 'amenity');

  const slot = (block, child) => {
    const on = block.id === highlightId;
    return (
      <div
        key={block.id}
        ref={on ? highlightRef : null}
        style={{
          position: 'relative',
          outline: on ? `2px solid ${theme.color.primary}` : 'none',
          outlineOffset: -2,
          borderRadius: on ? 4 : 0,
          transition: `outline-color ${theme.motion.base}`,
        }}
      >
        {on && (
          <span style={{ position: 'absolute', top: 4, left: 4, zIndex: 2, fontSize: 9, fontWeight: 700, color: '#FFFFFF', background: theme.color.primary, padding: '2px 6px', borderRadius: 3, letterSpacing: 0.3, textTransform: 'uppercase' }}>
            Live
          </span>
        )}
        {child}
      </div>
    );
  };

  return (
    <div style={{ border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, overflow: 'hidden', background: '#FFFFFF', boxShadow: theme.shadow.card, display: 'flex', flexDirection: 'column' }}>
      {/* Card header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px', borderBottom: `1px solid ${theme.color.borderSoft}`, background: '#FAFAFA', flexShrink: 0 }}>
        <KindBadge kind={kind} />
        <span style={{ fontSize: 13, fontWeight: 600, color: theme.color.text }}>{templateName}</span>
        <span style={{ fontSize: 12, color: theme.color.textMuted }}>· {versionName}</span>
      </div>

      {/* Scrollable template body */}
      <div ref={scrollRef} style={{ height: 480, overflowY: 'auto' }}>
        {heroes.map((b) => slot(b, <HeroBlockView block={b} height={120} />))}
        {images.map((b) => slot(b, <ImageBlockView block={b} height={120} />))}
        {bodies.map((b) => slot(b, <BodyBlockView block={b} />))}
        {amenities.length > 0 && (
          kind === 'irtv' ? (
            amenities.map((b) => slot(b, <AmenityBlockViewOverlay block={b} height={220} />))
          ) : (
            <div style={{ padding: '14px 16px 18px', borderTop: `1px solid ${theme.color.borderSoft}` }}>
              <div style={{ display: 'grid', gridTemplateColumns: amenities.length > 1 ? '1fr 1fr' : '1fr', gap: 14 }}>
                {amenities.map((b) => slot(b, <AmenityBlockView block={b} imageHeight={100} />))}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export { INK, PANEL };
