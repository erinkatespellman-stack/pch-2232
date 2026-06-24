import React, { useEffect, useState } from 'react';
import theme from '../theme';
import { trackClick, trackAIInteraction } from '../tracking/sessionTracker';
import { addBlock } from '../store/blockStore';
import { TEXT_CANDIDATES, IMAGE_CANDIDATES, PROPERTY_URL } from '../content/blockCandidates';

// Create-New flow for text & image content blocks. Mirrors the amenity discovery
// experience (Guide AI → review AI candidates → add to library): the user points
// the AI at their website, it "reads" the page and surfaces on-brand candidates,
// and accepted ones become real content blocks. Parametrized by `kind`.

// ──────── Per-kind config ────────

const KIND = {
  text: {
    componentId: 'body-copy',
    chip: 'body-copy',
    title: 'Create a text content block',
    lead: "Tell us what copy you need, and our AI reads your website and drafts on-brand options you can approve before anything is saved.",
    needLabel: 'What copy do you need?',
    needPlaceholder: 'e.g. Concierge sign-off, Welcome message',
    needPrefill: 'Concierge sign-off',
    withTone: true,
    generating: 'Reading your website and drafting copy…',
    reviewTitle: 'Review AI-drafted copy',
    reviewLead: 'Drafted in your brand tone from your website. Preview and add the ones you want — you can edit any block once it’s in your library.',
    candidates: TEXT_CANDIDATES,
    toBlock: (c) => ({ componentId: 'body-copy', name: c.name, values: { text: c.text } }),
  },
  image: {
    componentId: 'image',
    chip: 'image',
    title: 'Create an image content block',
    lead: "Tell us what image you need, and our AI scans your website and surfaces the best matches you can approve before anything is saved.",
    needLabel: 'What image are you looking for?',
    needPlaceholder: 'e.g. Oceanfront pool at sunset',
    needPrefill: '',
    withTone: false,
    generating: 'Scanning your website for matching images…',
    reviewTitle: 'Review AI-found images',
    reviewLead: 'Pulled from your website’s photography. Select the images you want to add — you can swap or recaption any block once it’s in your library.',
    candidates: IMAGE_CANDIDATES,
    toBlock: (c) => ({ componentId: 'image', name: c.name, values: { image: c.image, caption: c.caption, alt: c.alt } }),
  },
};

// ──────── Icons ────────

function SparkleIcon({ color = theme.color.primary, size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden style={{ flexShrink: 0 }}>
      <path d="M7 1.2 8.1 4.4 11.3 5.5 8.1 6.6 7 9.8 5.9 6.6 2.7 5.5 5.9 4.4 7 1.2Z" fill={color} />
    </svg>
  );
}
function ArrowRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M2.5 7h8M7 3.5 10.5 7 7 10.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function CheckIcon({ color = '#FFFFFF' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M2.5 6.2 5 8.7 9.5 3.6" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ──────── Shared chrome ────────

function Overlay({ onCancel, width, children }) {
  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(20,26,34,0.45)', zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
        animation: 'fadeIn 160ms ease-out',
      }}
    >
      <style>{`@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } } @keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#FFFFFF', width, maxWidth: '100%', maxHeight: '90vh',
          borderRadius: theme.radius.xl, boxShadow: theme.shadow.modal,
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return <div style={{ fontSize: 13, fontWeight: 600, color: theme.color.text, marginBottom: 4 }}>{children}</div>;
}
function FieldHelp({ children }) {
  return <div style={{ fontSize: 12, color: theme.color.textMuted, lineHeight: 1.5, marginBottom: 10 }}>{children}</div>;
}
const inputStyle = {
  width: '100%', height: 38, padding: '0 12px',
  border: `1px solid ${theme.color.borderStrong}`, borderRadius: theme.radius.md,
  fontSize: 13, background: '#FFFFFF', color: theme.color.text, outline: 'none', fontFamily: theme.font.family,
};

function BrandMatchBar({ value }) {
  const strong = value >= 85;
  const c = strong ? theme.color.success : '#E0892F';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 5, borderRadius: 3, background: '#ECECEC', overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: c, borderRadius: 3 }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: 600, color: c, whiteSpace: 'nowrap' }}>{value}% brand match</span>
    </div>
  );
}

function BestMatchBadge() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', color: '#7A4DD0', background: '#F1EAFB', padding: '3px 8px', borderRadius: theme.radius.pill, whiteSpace: 'nowrap' }}>
      <SparkleIcon color="#7A4DD0" size={10} /> Best match
    </span>
  );
}

function Source({ children }) {
  return <span style={{ fontSize: 11.5, color: theme.color.textSubtle }}>Found on {children}</span>;
}

// ──────── Steps ────────

function GuideStep({ cfg, url, setUrl, need, setNeed, tone, setTone, onCancel, onGenerate }) {
  return (
    <div style={{ padding: '24px 28px 28px', overflowY: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: theme.color.aiBlueBg, color: theme.color.primary, fontSize: 11, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', padding: '4px 10px', borderRadius: theme.radius.pill, marginBottom: 12 }}>
        <SparkleIcon /> AI-assisted
      </div>
      <div style={{ fontSize: 20, fontWeight: 600, color: theme.color.text, marginBottom: 6 }}>{cfg.title}</div>
      <div style={{ fontSize: 13, color: theme.color.textMuted, lineHeight: 1.55, marginBottom: 20 }}>{cfg.lead}</div>

      <FieldLabel>{cfg.needLabel}</FieldLabel>
      <FieldHelp>Describe what you’re after and the AI will look for it on your site.</FieldHelp>
      <input value={need} onChange={(e) => setNeed(e.target.value)} style={inputStyle} placeholder={cfg.needPlaceholder} />

      <div style={{ height: 18 }} />
      <FieldLabel>Your property website</FieldLabel>
      <FieldHelp>The AI reads this page to source on-brand {cfg.componentId === 'image' ? 'imagery' : 'copy'}.</FieldHelp>
      <input value={url} onChange={(e) => setUrl(e.target.value)} style={inputStyle} placeholder="https://" />

      {cfg.withTone && (
        <>
          <div style={{ height: 18 }} />
          <FieldLabel>Brand tone</FieldLabel>
          <FieldHelp>Choose the voice applied to drafted copy. System-defined tones maintain brand consistency.</FieldHelp>
          <div style={{ display: 'flex', gap: 10 }}>
            {['Ritz-Carlton', 'Marriott Bonvoy'].map((t) => {
              const active = tone === t;
              return (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  style={{ flex: 1, padding: '10px 14px', borderRadius: theme.radius.md, border: `1px solid ${active ? theme.color.text : theme.color.border}`, background: active ? theme.color.text : '#FFFFFF', color: active ? '#FFFFFF' : theme.color.text, fontSize: 13, fontWeight: active ? 600 : 500, cursor: 'pointer', transition: `all ${theme.motion.fast}` }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 18 }}>
        <SparkleIcon />
        <span style={{ fontSize: 12, color: theme.color.primary }}>Review and approve before anything is saved to your library.</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
        <button onClick={onCancel} style={{ background: 'transparent', border: 'none', color: theme.color.textMuted, fontSize: 13, cursor: 'pointer', padding: '8px 4px' }}>Cancel</button>
        <button onClick={onGenerate} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: theme.color.text, color: '#FFFFFF', border: 'none', borderRadius: theme.radius.pill, padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          Generate <ArrowRight />
        </button>
      </div>
    </div>
  );
}

function GeneratingStep({ label }) {
  return (
    <div style={{ padding: '64px 28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
      <div style={{ width: 38, height: 38, borderRadius: '50%', border: `3px solid ${theme.color.aiBlueBg}`, borderTopColor: theme.color.primary, animation: 'spin 0.8s linear infinite' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 500, color: theme.color.text }}>
        <SparkleIcon /> {label}
      </div>
    </div>
  );
}

function TextCandidateCard({ c, added, onToggle }) {
  return (
    <div style={{ background: '#FFFFFF', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10, boxShadow: theme.shadow.card }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: theme.color.text }}>{c.name}</div>
        {c.bestMatch && <BestMatchBadge />}
      </div>
      <BrandMatchBar value={c.brandMatch} />
      <div style={{ fontSize: 12.5, color: theme.color.text, lineHeight: 1.65, whiteSpace: 'pre-wrap', background: '#FBFBFB', border: `1px solid ${theme.color.borderSoft}`, borderRadius: theme.radius.md, padding: '12px 14px' }}>
        {c.text}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Source>{c.source}</Source>
        <button
          onClick={onToggle}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: theme.radius.md, border: 'none', background: added ? theme.color.success : theme.color.link, color: '#FFFFFF', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
        >
          {added && <CheckIcon />} {added ? 'Added' : 'Add to library'}
        </button>
      </div>
    </div>
  );
}

function ImageCandidateCard({ c, added, onToggle }) {
  return (
    <div
      onClick={onToggle}
      style={{ position: 'relative', background: '#FFFFFF', border: `2px solid ${added ? theme.color.success : theme.color.border}`, borderRadius: theme.radius.lg, overflow: 'hidden', cursor: 'pointer', boxShadow: theme.shadow.card, transition: `border-color ${theme.motion.fast}` }}
    >
      <div style={{ height: 130, overflow: 'hidden', position: 'relative' }}>
        <img src={c.image} alt={c.alt} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        {c.bestMatch && <div style={{ position: 'absolute', top: 8, left: 8 }}><BestMatchBadge /></div>}
        <div style={{ position: 'absolute', top: 8, right: 8, width: 22, height: 22, borderRadius: '50%', background: added ? theme.color.success : 'rgba(255,255,255,0.92)', border: `1px solid ${added ? theme.color.success : theme.color.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {added && <CheckIcon />}
        </div>
      </div>
      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: theme.color.text }}>{c.name}</div>
        <BrandMatchBar value={c.brandMatch} />
        <Source>{c.source}</Source>
      </div>
    </div>
  );
}

function ReviewStep({ cfg, added, toggle, onCancel, onDone }) {
  const isImage = cfg.componentId === 'image';
  const count = added.size;
  return (
    <>
      <div style={{ padding: '24px 28px 8px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 600, color: theme.color.text, marginBottom: 6 }}>{cfg.reviewTitle}</div>
            <div style={{ fontSize: 13, color: theme.color.textMuted, lineHeight: 1.55, maxWidth: 600 }}>{cfg.reviewLead}</div>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: theme.color.successBg, color: theme.color.success, fontSize: 12, fontWeight: 600, padding: '6px 12px', borderRadius: theme.radius.pill, whiteSpace: 'nowrap', flexShrink: 0 }}>
            <CheckIcon color={theme.color.success} /> Ritz-Carlton brand tone applied
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px 12px' }}>
        {isImage ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {cfg.candidates.map((c) => (
              <ImageCandidateCard key={c.key} c={c} added={added.has(c.key)} onToggle={() => toggle(c.key)} />
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {cfg.candidates.map((c) => (
              <TextCandidateCard key={c.key} c={c} added={added.has(c.key)} onToggle={() => toggle(c.key)} />
            ))}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 28px 24px', borderTop: `1px solid ${theme.color.borderSoft}` }}>
        <button onClick={onCancel} style={{ background: 'transparent', border: 'none', color: theme.color.textMuted, fontSize: 13, cursor: 'pointer', padding: '8px 4px' }}>Cancel</button>
        <button
          onClick={onDone}
          disabled={count === 0}
          style={{ background: count === 0 ? '#C9C9C9' : theme.color.text, color: '#FFFFFF', border: 'none', borderRadius: theme.radius.pill, padding: '10px 26px', fontSize: 13, fontWeight: 600, cursor: count === 0 ? 'default' : 'pointer' }}
        >
          {count === 0 ? 'Select to add' : `Add ${count} to library`}
        </button>
      </div>
    </>
  );
}

// ──────── Container ────────

export default function CreateBlockModal({ kind, onCancel, onCreated }) {
  const cfg = KIND[kind];
  const [step, setStep] = useState('guide');
  const [url, setUrl] = useState(PROPERTY_URL);
  const [need, setNeed] = useState(cfg.needPrefill);
  const [tone, setTone] = useState('Ritz-Carlton');
  const [added, setAdded] = useState(() => new Set());

  // Brief "AI is working" pause before showing candidates.
  useEffect(() => {
    if (step !== 'generating') return undefined;
    const id = setTimeout(() => setStep('review'), 1100);
    return () => clearTimeout(id);
  }, [step]);

  const toggle = (key) => {
    setAdded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
    trackAIInteraction('create_block_toggle_candidate', { kind, candidate: key });
  };

  const handleGenerate = () => {
    trackAIInteraction('create_block_generate', { kind, need: need.trim(), tone: cfg.withTone ? tone : undefined });
    setStep('generating');
  };

  const handleDone = () => {
    const chosen = cfg.candidates.filter((c) => added.has(c.key));
    const ids = chosen.map((c) => addBlock(cfg.toBlock(c)));
    trackAIInteraction('create_block_committed', { kind, added: ids.length });
    trackClick('create_block_done', { kind, added: ids.length });
    onCreated(ids, cfg.chip);
  };

  const width = step === 'review' && kind === 'image' ? 940 : step === 'review' ? 820 : 540;

  return (
    <Overlay onCancel={onCancel} width={width}>
      {step === 'guide' && (
        <GuideStep
          cfg={cfg}
          url={url} setUrl={setUrl}
          need={need} setNeed={setNeed}
          tone={tone} setTone={setTone}
          onCancel={onCancel}
          onGenerate={handleGenerate}
        />
      )}
      {step === 'generating' && <GeneratingStep label={cfg.generating} />}
      {step === 'review' && (
        <ReviewStep cfg={cfg} added={added} toggle={toggle} onCancel={onCancel} onDone={handleDone} />
      )}
    </Overlay>
  );
}
