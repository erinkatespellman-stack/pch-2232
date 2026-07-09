import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Shell from '../components/Shell';
import theme from '../theme';
import { BlockView, MiniTemplate } from '../components/BlockRender';
import { trackPageVisit, trackClick, trackAIInteraction } from '../tracking/sessionTracker';
import {
  useBlockState,
  getBlock,
  getUsage,
  resolveVersion,
  updateBlockValue,
  updateBlockTags,
  renameBlock,
  duplicateBlock,
  toggleBlockInVersion,
  getAllVersions,
} from '../store/blockStore';
import { COMPONENTS, BLOCK_TAGS } from '../content/blocks';
import { LIBRARY_IMAGES } from '../content/emailContent';

// ──────── Icons ────────

function SparkIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
      <path d="M6 1 7.1 4.4 10.5 5.5 7.1 6.6 6 10 4.9 6.6 1.5 5.5 4.9 4.4Z" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M9.5 2.5 11.5 4.5 5 11H3V9L9.5 2.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M8.2 3.8 10.2 5.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function DuplicateIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden>
      <rect x="4.5" y="4.5" width="7.5" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9.5 4.5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v5A1.5 1.5 0 0 0 3 9.5h1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M2.5 6.2 5 8.7 9.5 3.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ──────── Inline title editor ────────

function InlineTitleEditor({ name, blockId }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(name);
  const [hover, setHover] = React.useState(false);
  const inputRef = React.useRef(null);

  React.useEffect(() => { setDraft(name); }, [name]);
  React.useEffect(() => { if (editing) inputRef.current?.select(); }, [editing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== name) {
      renameBlock(blockId, trimmed);
      trackClick('rename_block', { block: blockId });
    } else {
      setDraft(name);
    }
    setEditing(false);
  };

  const cancel = () => { setDraft(name); setEditing(false); };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') cancel(); }}
        style={{
          fontSize: 24, fontWeight: 600, letterSpacing: -0.2, color: '#1A1A1A',
          border: 'none', borderBottom: `2px solid ${theme.color.primary}`, outline: 'none',
          background: 'transparent', fontFamily: 'inherit', padding: '0 2px',
          minWidth: 200, width: `${Math.max(draft.length, 10)}ch`,
        }}
        autoFocus
      />
    );
  }

  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => setEditing(true)}
      title="Click to rename"
      style={{
        background: hover ? '#F4F4F4' : 'transparent', border: 'none', borderRadius: 6,
        padding: '2px 6px 2px 2px', margin: '0 -6px 0 -2px', cursor: 'text',
        display: 'inline-flex', alignItems: 'center', gap: 8,
        fontSize: 24, fontWeight: 600, letterSpacing: -0.2, color: theme.color.text,
        fontFamily: 'inherit', transition: 'background 120ms',
      }}
    >
      {name}
      <span style={{ color: theme.color.textSubtle, opacity: hover ? 1 : 0, transition: 'opacity 120ms', display: 'flex' }}>
        <EditIcon />
      </span>
    </button>
  );
}

// ──────── Component chip ────────

function ComponentChip({ name }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#FFFFFF', background: theme.color.primary, padding: '4px 10px', borderRadius: theme.radius.pill, letterSpacing: 0.4, textTransform: 'uppercase' }}>
      <SparkIcon /> {name}
    </span>
  );
}

// ──────── Publish modal ────────

function PublishModal({ blockId, onClose }) {
  useBlockState();
  const existing = new Set(getUsage(blockId).map((u) => `${u.templateId}/${u.versionId}`));
  const [pending, setPending] = useState(new Set(existing));

  const byTemplate = [];
  getAllVersions().forEach((v) => {
    let g = byTemplate.find((x) => x.templateId === v.templateId);
    if (!g) { g = { templateId: v.templateId, templateName: v.templateName, versions: [] }; byTemplate.push(g); }
    g.versions.push(v);
  });

  const toggle = (key) => {
    setPending((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const apply = () => {
    getAllVersions().forEach((v) => {
      const key = `${v.templateId}/${v.versionId}`;
      const wasOn = existing.has(key);
      const nowOn = pending.has(key);
      if (wasOn !== nowOn) {
        toggleBlockInVersion(blockId, v.templateId, v.versionId);
        trackClick(nowOn ? 'publish_block' : 'unpublish_block', { block: blockId, template: v.templateId, version: v.versionId });
      }
    });
    onClose();
  };

  const addedCount = [...pending].filter((k) => !existing.has(k)).length;
  const removedCount = [...existing].filter((k) => !pending.has(k)).length;
  const changed = addedCount + removedCount;

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(20,26,34,0.48)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: '#FFFFFF', width: 480, maxWidth: '92vw', borderRadius: theme.radius.xl, boxShadow: theme.shadow.modal, overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}
      >
        {/* Modal header */}
        <div style={{ padding: '24px 28px 18px', borderBottom: `1px solid ${theme.color.border}` }}>
          <div style={{ fontSize: 18, fontWeight: 600, color: theme.color.text, marginBottom: 6 }}>Publish Block</div>
          <div style={{ fontSize: 13, color: theme.color.textMuted, lineHeight: 1.5 }}>
            Choose which template versions will include this block. Your edits flow to every selected version live.
          </div>
        </div>

        {/* Version list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 28px' }}>
          {byTemplate.map((g) => (
            <div key={g.templateId} style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: theme.color.textSubtle, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10 }}>
                {g.templateName}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {g.versions.map((v) => {
                  const key = `${v.templateId}/${v.versionId}`;
                  const on = pending.has(key);
                  return (
                    <button
                      key={v.versionId}
                      onClick={() => toggle(key)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        background: on ? theme.color.aiBlueBg : '#FAFAFA',
                        border: `1px solid ${on ? theme.color.primary : theme.color.border}`,
                        borderRadius: theme.radius.md, padding: '11px 14px',
                        cursor: 'pointer', textAlign: 'left', transition: `all ${theme.motion.fast}`,
                      }}
                    >
                      <span style={{
                        width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                        border: `1.5px solid ${on ? theme.color.primary : theme.color.borderStrong}`,
                        background: on ? theme.color.primary : '#FFFFFF',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: `all ${theme.motion.fast}`,
                      }}>
                        {on && <CheckIcon />}
                      </span>
                      <span style={{ fontSize: 13.5, fontWeight: on ? 600 : 500, color: theme.color.text }}>{v.versionName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 28px', borderTop: `1px solid ${theme.color.border}`, background: '#FAFAFA', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: 12.5, color: theme.color.textMuted }}>
            {changed === 0 ? 'No changes' : `${changed} change${changed > 1 ? 's' : ''} pending`}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onClose}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#F0F0F0'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; }}
              style={{ background: '#FFFFFF', color: theme.color.text, border: `1px solid ${theme.color.borderStrong}`, borderRadius: theme.radius.md, padding: '9px 18px', fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
            >
              Cancel
            </button>
            <button
              onClick={apply}
              onMouseEnter={(e) => { e.currentTarget.style.background = theme.color.primaryHover; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = theme.color.primary; }}
              style={{ background: theme.color.primary, color: '#FFFFFF', border: 'none', borderRadius: theme.radius.md, padding: '9px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────── Live block preview ────────

// Wraps the block in a simulated email-context card so it looks like it would
// in a real template — same background, max-width, and styling as the email.
function BlockPreviewCard({ block }) {
  const isAmenity = block.componentId === 'amenity';
  const isBody = block.componentId === 'body-copy';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: theme.color.textSubtle, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 14 }}>
        Block Preview · updates as you edit
      </div>
      {/* Simulated email chrome */}
      <div style={{ width: '100%', maxWidth: 520, background: '#E9F1FA', borderRadius: theme.radius.lg, padding: '24px 28px', boxShadow: theme.shadow.card }}>
        <div style={{ background: '#FFFFFF', borderRadius: 6, overflow: 'hidden' }}>
          {/* Email header stub */}
          <div style={{ background: '#1C1C1C', height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 60, height: 10, background: 'rgba(255,255,255,0.3)', borderRadius: 3 }} />
          </div>
          {/* Block rendered in context */}
          <div style={{ padding: isAmenity ? '20px 20px' : isBody ? 0 : 0 }}>
            {isAmenity ? (
              <div style={{ maxWidth: 280, margin: '0 auto' }}>
                <BlockView block={block} imageHeight={160} />
              </div>
            ) : (
              <BlockView block={block} height={200} />
            )}
          </div>
          {/* Email footer stub */}
          <div style={{ borderTop: '1px solid #E9E9E9', padding: '14px 20px', display: 'flex', justifyContent: 'center', gap: 16 }}>
            {[48, 36, 52].map((w, i) => (
              <div key={i} style={{ width: w, height: 8, background: '#E9E9E9', borderRadius: 3 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────── Tag editor ────────

function TagEditor({ blockId, tags }) {
  const [open, setOpen] = useState(false);
  const current = tags || [];
  const available = BLOCK_TAGS.filter((t) => !current.includes(t));

  const remove = (tag) => updateBlockTags(blockId, current.filter((t) => t !== tag));
  const add = (tag) => { updateBlockTags(blockId, [...current, tag]); setOpen(false); };

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: theme.color.text, marginBottom: 10 }}>Tags</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: current.length ? 8 : 0 }}>
        {current.map((tag) => (
          <span
            key={tag}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 500, color: theme.color.primary, background: theme.color.aiBlueBg, border: `1px solid ${theme.color.aiBlueBorder}`, padding: '3px 10px', borderRadius: theme.radius.pill }}
          >
            {tag}
            <button
              onClick={() => remove(tag)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: theme.color.primary, fontSize: 14, lineHeight: 1, padding: '0 0 0 2px', display: 'flex', alignItems: 'center' }}
              aria-label={`Remove ${tag}`}
            >
              ×
            </button>
          </span>
        ))}
        {available.length > 0 && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setOpen((v) => !v)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 500, color: theme.color.textMuted, background: '#F4F4F4', border: `1px dashed ${theme.color.borderStrong}`, padding: '3px 10px', borderRadius: theme.radius.pill, cursor: 'pointer' }}
            >
              + Add tag
            </button>
            {open && (
              <div style={{ position: 'absolute', top: 32, left: 0, background: '#FFFFFF', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, boxShadow: theme.shadow.overlay, padding: '6px 0', zIndex: 10, minWidth: 160, maxHeight: 220, overflowY: 'auto' }}>
                {available.map((tag) => (
                  <button
                    key={tag}
                    onMouseDown={() => add(tag)}
                    style={{ display: 'block', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', padding: '7px 14px', fontSize: 13, color: theme.color.text, cursor: 'pointer', fontFamily: 'inherit' }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = theme.color.aiBlueBg; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {current.length === 0 && (
        <div style={{ fontSize: 12, color: theme.color.textSubtle }}>No tags yet — add one to help template versions find this block.</div>
      )}
    </div>
  );
}

// ──────── Field inputs ────────

function FieldLabel({ children }) {
  return <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: theme.color.text, marginBottom: 7 }}>{children}</label>;
}

const inputBase = {
  width: '100%', border: `1px solid ${theme.color.borderStrong}`, borderRadius: theme.radius.md,
  padding: '10px 12px', fontSize: 14, fontFamily: 'inherit', color: theme.color.text, outline: 'none', background: '#FFFFFF',
};

function TextField({ field, value, onChange }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <FieldLabel>{field.label}</FieldLabel>
      <input
        value={value || ''} onChange={(e) => onChange(e.target.value)} style={inputBase}
        onFocus={(e) => (e.currentTarget.style.borderColor = theme.color.link)}
        onBlur={(e) => (e.currentTarget.style.borderColor = theme.color.borderStrong)}
      />
    </div>
  );
}

function LongTextField({ field, value, onChange }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <FieldLabel>{field.label}</FieldLabel>
      <textarea
        value={value || ''} onChange={(e) => onChange(e.target.value)}
        rows={field.key === 'text' ? 14 : 4}
        style={{ ...inputBase, lineHeight: 1.6, resize: 'vertical' }}
        onFocus={(e) => (e.currentTarget.style.borderColor = theme.color.link)}
        onBlur={(e) => (e.currentTarget.style.borderColor = theme.color.borderStrong)}
      />
    </div>
  );
}

function ImageField({ field, value, onChange }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <FieldLabel>{field.label}</FieldLabel>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {LIBRARY_IMAGES.map((img) => {
          const active = img.src === value;
          return (
            <button
              key={img.key} onClick={() => onChange(img.src)}
              style={{ position: 'relative', padding: 0, border: active ? `2px solid ${theme.color.primary}` : `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, overflow: 'hidden', cursor: 'pointer', aspectRatio: '1 / 1', background: '#F0F0F0' }}
            >
              <img src={img.src} alt={img.key} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              {active && (
                <span style={{ position: 'absolute', top: 4, right: 4, width: 18, height: 18, borderRadius: '50%', background: theme.color.primary, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>✓</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Field({ field, value, onChange }) {
  if (field.type === 'image') return <ImageField field={field} value={value} onChange={onChange} />;
  if (field.type === 'longtext') return <LongTextField field={field} value={value} onChange={onChange} />;
  return <TextField field={field} value={value} onChange={onChange} />;
}

// ──────── Page ────────

export default function BlockDetail() {
  const navigate = useNavigate();
  const { blockId } = useParams();
  const [publishOpen, setPublishOpen] = useState(false);
  useBlockState();

  useEffect(() => {
    trackPageVisit('block_detail');
  }, []);

  const block = getBlock(blockId);

  if (!block) {
    return (
      <Shell propertyName="The Ritz-Carlton, Amelia Island" propertyCode="AXAM" breadcrumbs={['Content Blocks', 'Not found']}>
        <main style={{ flex: 1, padding: 48, textAlign: 'center', color: theme.color.textMuted }}>
          <div style={{ fontSize: 16, marginBottom: 16 }}>That content block doesn't exist.</div>
          <button onClick={() => navigate('/blocks')} style={{ color: theme.color.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
            ← Back to Content Blocks
          </button>
        </main>
      </Shell>
    );
  }

  const comp = COMPONENTS[block.componentId];
  const usage = getUsage(block.id);

  const handleChange = (key, value) => {
    trackAIInteraction('edit_content_block', { block: block.id, field: key });
    updateBlockValue(block.id, key, value);
  };

  const handleDuplicate = () => {
    const newId = duplicateBlock(block.id);
    trackClick('duplicate_block', { from: block.id, to: newId });
    if (newId) navigate(`/blocks/${newId}`);
  };

  return (
    <Shell
      propertyName="The Ritz-Carlton, Amelia Island"
      propertyCode="AXAM"
      breadcrumbs={['Content Blocks', comp.name, block.name]}
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Sub-header */}
        <div style={{ padding: '14px 28px', borderBottom: `1px solid ${theme.color.border}`, background: '#FFFFFF', flexShrink: 0 }}>
          <button
            onClick={() => { trackClick('back_to_content_blocks'); navigate('/blocks'); }}
            style={{ background: 'transparent', border: 'none', color: theme.color.primary, fontSize: 11, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase', padding: 0, cursor: 'pointer', marginBottom: 8, display: 'block' }}
          >
            ← Content Blocks
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <ComponentChip name={comp.name} />
            <InlineTitleEditor name={block.name} blockId={block.id} />
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                onClick={handleDuplicate}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#F4FAFF'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: '#FFFFFF', color: theme.color.link, border: `1px solid ${theme.color.link}`, borderRadius: theme.radius.pill, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
              >
                <DuplicateIcon /> Duplicate
              </button>
              <button
                onClick={() => { trackClick('open_publish_modal', { block: block.id }); setPublishOpen(true); }}
                onMouseEnter={(e) => { e.currentTarget.style.background = theme.color.primaryHover; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = theme.color.primary; }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: theme.color.primary, color: '#FFFFFF', border: 'none', borderRadius: theme.radius.pill, padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
              >
                {usage.length > 0 ? `Published to ${usage.length}` : 'Publish'}
              </button>
            </div>
          </div>
        </div>

        {/* Two-pane: preview + published-to (left) | edit fields (right) */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>

          {/* Main: block preview + published-to section */}
          <main style={{ flex: 1, overflowY: 'auto', background: theme.color.appBg, padding: '32px 40px 60px' }}>
            <BlockPreviewCard block={block} />

            {/* Published to */}
            <div style={{ marginTop: 40 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: theme.color.textSubtle, letterSpacing: 0.5, textTransform: 'uppercase' }}>
                  Published to
                </div>
                {usage.length > 0 && (
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: theme.color.primary, background: theme.color.aiBlueBg, padding: '2px 9px', borderRadius: theme.radius.pill }}>
                    {usage.length}
                  </span>
                )}
                <button
                  onClick={() => setPublishOpen(true)}
                  style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: theme.color.link, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Manage →
                </button>
              </div>

              {usage.length === 0 ? (
                <div style={{ background: '#FFFFFF', border: `1px dashed ${theme.color.border}`, borderRadius: theme.radius.lg, padding: '28px 24px', textAlign: 'center' }}>
                  <div style={{ fontSize: 13.5, color: theme.color.textMuted, marginBottom: 12 }}>
                    This block isn't published to any template yet.
                  </div>
                  <button
                    onClick={() => setPublishOpen(true)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = theme.color.primaryHover; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = theme.color.primary; }}
                    style={{ background: theme.color.primary, color: '#FFFFFF', border: 'none', borderRadius: theme.radius.md, padding: '9px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
                  >
                    Publish block
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 22, alignItems: 'start' }}>
                  {usage.map((u) => (
                    <MiniTemplate
                      key={`${u.templateId}-${u.versionId}`}
                      version={resolveVersion(u.templateId, u.versionId)}
                      templateName={u.templateName}
                      versionName={u.versionName}
                      kind={u.kind}
                      highlightId={block.id}
                    />
                  ))}
                </div>
              )}
            </div>
          </main>

          {/* Right: edit fields */}
          <div style={{ width: 420, flexShrink: 0, borderLeft: `1px solid ${theme.color.border}`, background: '#FFFFFF', overflowY: 'auto', padding: '24px 26px 40px' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: theme.color.textSubtle, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 20 }}>
              Edit block
            </div>
            <TagEditor blockId={block.id} tags={block.tags} />
            <div style={{ height: 1, background: theme.color.border, margin: '4px 0 22px' }} />
            {comp.fields.map((field) => (
              <Field key={field.key} field={field} value={block.values[field.key]} onChange={(v) => handleChange(field.key, v)} />
            ))}
          </div>
        </div>
      </div>

      {publishOpen && (
        <PublishModal blockId={block.id} onClose={() => setPublishOpen(false)} />
      )}
    </Shell>
  );
}
