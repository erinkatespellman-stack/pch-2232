import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Shell from '../components/Shell';
import AudienceLibraryModal from '../components/AudienceLibraryModal';
import GuideAIModal from '../components/GuideAIModal';
import ReviewAmenitiesModal from '../components/ReviewAmenitiesModal';
import CreateBlockModal from '../components/CreateBlockModal';
import MicroSurvey from '../components/MicroSurvey';
import BlockCard from '../components/BlockCard';
import theme from '../theme';
import { trackPageVisit, trackClick, trackSurveyResponse, getMode } from '../tracking/sessionTracker';
import { completeDiscovery, getAmenityState, setDiscoveryAudience } from '../store/amenityStore';
import { useBlockState, getBlocksByComponent, addAmenityBlocks, duplicateBlock } from '../store/blockStore';
import { COMPONENTS, COMPONENT_ORDER, AMENITY_CATEGORIES, TEMPLATES, TEMPLATE_KIND, BLOCK_TAGS } from '../content/blocks';

// ──────── Icons ────────

function ChevronDown() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M6 1.5v9M1.5 6h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden style={{ flexShrink: 0 }}>
      <path d="M7 1.2 8.1 4.4 11.3 5.5 8.1 6.6 7 9.8 5.9 6.6 2.7 5.5 5.9 4.4 7 1.2Z" fill={theme.color.primary} />
      <path d="m11 9 .5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5L11 9Z" fill={theme.color.primary} opacity="0.6" />
    </svg>
  );
}

// ──────── Top-level tabs (Templates ↔ Content Blocks) ────────

function LibraryTabs({ active, onSelect, counts }) {
  const tabs = [
    { key: 'templates', label: 'Guest Communications', count: counts.templates },
    { key: 'blocks', label: 'Content Blocks', count: counts.blocks },
  ];
  return (
    <div style={{ display: 'flex', gap: 28, borderBottom: `1px solid ${theme.color.border}`, marginBottom: 22 }}>
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <button
            key={t.key}
            onClick={() => onSelect(t.key)}
            style={{
              position: 'relative',
              background: 'transparent',
              border: 'none',
              padding: '0 2px 12px',
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: on ? 600 : 500,
              color: on ? theme.color.text : theme.color.textMuted,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {t.label}
            <span style={{ fontSize: 12, fontWeight: 600, color: on ? theme.color.primary : theme.color.textSubtle, background: on ? theme.color.aiBlueBg : '#F1F1F1', padding: '1px 8px', borderRadius: theme.radius.pill }}>
              {t.count}
            </span>
            {on && <span style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, background: theme.color.text, borderRadius: 2 }} />}
          </button>
        );
      })}
    </div>
  );
}

// ──────── Filter chips (component type) ────────

function Chip({ label, count, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        height: 32,
        padding: '0 13px',
        borderRadius: theme.radius.pill,
        background: active ? theme.color.pillActiveBg : theme.color.pillBg,
        border: `1px solid ${active ? theme.color.pillActiveBorder : theme.color.pillBorder}`,
        color: active ? theme.color.pillActiveText : theme.color.text,
        fontSize: 13,
        fontWeight: active ? 600 : 500,
        cursor: 'pointer',
        transition: `all ${theme.motion.fast}`,
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {label}
      {count != null && <span style={{ fontSize: 11.5, color: active ? theme.color.pillActiveText : theme.color.textSubtle }}>{count}</span>}
    </button>
  );
}

// ──────── Secondary facet dropdown (Audience / Category) ────────

function FacetSelect({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) || options[0];
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        style={{
          height: 32,
          padding: '0 12px',
          borderRadius: theme.radius.pill,
          background: value ? theme.color.pillActiveBg : '#FFFFFF',
          border: `1px solid ${value ? theme.color.pillActiveBorder : theme.color.pillBorder}`,
          color: theme.color.text,
          fontSize: 13,
          fontWeight: 500,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
        }}
      >
        <span style={{ color: theme.color.textMuted, fontSize: 12 }}>{label}:</span>
        {current.label}
        <ChevronDown />
      </button>
      {open && (
        <div style={{ position: 'absolute', top: 38, left: 0, minWidth: 180, background: '#FFFFFF', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, boxShadow: theme.shadow.overlay, padding: '4px 0', zIndex: 6 }}>
          {options.map((o) => (
            <button
              key={o.label}
              onMouseDown={() => { onChange(o.value); setOpen(false); }}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                background: o.value === value ? '#F3EFFC' : 'transparent',
                border: 'none',
                padding: '8px 14px',
                fontSize: 13,
                color: theme.color.text,
                cursor: 'pointer',
                fontWeight: o.value === value ? 600 : 500,
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ──────── Template card (the "vehicles") ────────

const TEMPLATE_THUMB = {
  'pre-arrival-email': '/images/pre-arrival-email.png',
  'travel-planner': '/images/travel-planner.png',
};

function KindBadge({ kind }) {
  const k = TEMPLATE_KIND[kind] || TEMPLATE_KIND.email;
  return (
    <span style={{ fontSize: 11, fontWeight: 700, color: k.color, background: k.tint, padding: '3px 9px', borderRadius: theme.radius.pill, letterSpacing: 0.3, whiteSpace: 'nowrap', flexShrink: 0 }}>
      {k.label}
    </span>
  );
}

// Browser-chrome mockup for channels without a real screenshot asset yet.
function WebsiteThumb() {
  return (
    <div style={{ width: '100%', height: '100%', background: '#EDEDED', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 22, flexShrink: 0, background: '#E2E2E2', display: 'flex', alignItems: 'center', gap: 4, padding: '0 8px' }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF6159' }} />
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFC02E' }} />
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#28C93F' }} />
        <span style={{ marginLeft: 8, flex: 1, height: 12, background: '#FFFFFF', borderRadius: 3 }} />
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <img src="/images/library/ocean-pool.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </div>
    </div>
  );
}

// TV-bezel mockup for in-room entertainment screens.
function GuestRoomTVThumb() {
  return (
    <div style={{ width: '100%', height: '100%', background: '#111114', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
      <div style={{ width: '100%', height: '100%', border: '3px solid #2A2A2E', borderRadius: 6, overflow: 'hidden', position: 'relative', background: '#000' }}>
        <img src="/images/library/beach-deck.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        <div style={{ position: 'absolute', bottom: 8, left: 8, right: 8, height: 3, background: 'rgba(255,255,255,0.55)', borderRadius: 2 }} />
      </div>
    </div>
  );
}

function ChannelThumb({ template }) {
  const src = TEMPLATE_THUMB[template.id];
  if (src) return <img src={src} alt={template.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  if (template.kind === 'website') return <WebsiteThumb />;
  if (template.kind === 'irtv') return <GuestRoomTVThumb />;
  return null;
}

function TemplateCard({ template, onOpen }) {
  const [hover, setHover] = useState(false);
  const count = template.versions.length;
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onOpen}
      style={{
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
      <div style={{ height: 140, width: '100%', overflow: 'hidden', borderBottom: `1px solid ${theme.color.borderSoft}` }}>
        <ChannelThumb template={template} />
      </div>
      <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: 17, fontWeight: 600, color: theme.color.text }}>{template.name}</div>
          <KindBadge kind={template.kind} />
        </div>
        <div style={{ fontSize: 12.5, color: theme.color.textMuted }}>
          {count} {count === 1 ? 'version' : 'versions'}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onOpen(); }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#F4FAFF'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; }}
          style={{
            marginTop: 2,
            width: '100%',
            background: '#FFFFFF',
            color: theme.color.link,
            border: `1px solid ${theme.color.link}`,
            borderRadius: theme.radius.pill,
            padding: '9px 16px',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            transition: `background ${theme.motion.fast}`,
          }}
        >
          {template.kind === 'email' ? 'Manage Versions' : 'Manage'}
        </button>
      </div>
    </div>
  );
}

// ──────── Content-block component section ────────

function ComponentSection({ componentId, blocks, onOpen, onDuplicate }) {
  const comp = COMPONENTS[componentId];
  if (blocks.length === 0) return null;
  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 4 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0, color: theme.color.text }}>{comp.name}</h2>
        <span style={{ fontSize: 12.5, color: theme.color.textSubtle }}>Component · {blocks.length} {blocks.length === 1 ? 'block' : 'blocks'}</span>
      </div>
      <div style={{ fontSize: 13, color: theme.color.textMuted, marginBottom: 16 }}>{comp.blurb}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(232px, 1fr))', gap: 18 }}>
        {blocks.map((b) => (
          <BlockCard key={b.id} block={b} onOpen={() => onOpen(b.id)} onDuplicate={() => onDuplicate(b.id)} />
        ))}
      </div>
    </section>
  );
}

const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20, maxWidth: 1040 };

// ──────── Create-New menu item ────────

function CreateMenuItem({ title, desc, onMouseDown }) {
  return (
    <button
      onMouseDown={onMouseDown}
      onMouseEnter={(e) => { e.currentTarget.style.background = '#F4FAFF'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
      style={{ display: 'flex', alignItems: 'flex-start', gap: 10, width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderRadius: theme.radius.md, padding: '10px', cursor: 'pointer', transition: `background ${theme.motion.fast}` }}
    >
      <span style={{ width: 30, height: 30, flexShrink: 0, borderRadius: 8, background: theme.color.aiBlueBg, color: theme.color.primary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <SparkleIcon />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: theme.color.text }}>{title}</span>
        <span style={{ fontSize: 12, color: theme.color.textMuted, lineHeight: 1.4 }}>{desc}</span>
      </span>
    </button>
  );
}

// ──────── Page ────────

export default function Library({ initialTab = 'templates' }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState('all'); // component-type filter (blocks tab)
  const [category, setCategory] = useState(null); // amenity category facet
  const [audience, setAudience] = useState(null); // amenity audience facet
  const [tag, setTag] = useState(null); // tag filter
  const [createOpen, setCreateOpen] = useState(false);
  const [modal, setModal] = useState(null); // null | 'audience' | 'guide' | 'review'
  const [showSurvey, setShowSurvey] = useState(false);

  useBlockState(); // re-render when blocks change (incl. newly discovered amenities)

  useEffect(() => {
    trackPageVisit('library');
  }, []);

  // Block counts for the tab badges + chips.
  const blocksByComp = COMPONENT_ORDER.reduce((acc, c) => {
    acc[c] = getBlocksByComponent(c);
    return acc;
  }, {});
  const totalBlocks = COMPONENT_ORDER.reduce((n, c) => n + blocksByComp[c].length, 0);

  const matches = (b) => {
    if (query && !b.name.toLowerCase().includes(query.toLowerCase())) return false;
    if (category && !(b.componentId === 'amenity' && b.category === category)) return false;
    if (audience && !(b.componentId === 'amenity' && b.target === audience)) return false;
    if (tag && !(b.tags || []).includes(tag)) return false;
    return true;
  };

  const startAmenityCreation = () => {
    setCreateOpen(false);
    trackClick('create_new_amenity');
    setModal('audience');
  };

  const startTextCreation = () => {
    setCreateOpen(false);
    trackClick('create_new_text');
    setModal('create-text');
  };

  const startImageCreation = () => {
    setCreateOpen(false);
    trackClick('create_new_image');
    setModal('create-image');
  };

  const openBlock = (id) => {
    trackClick('open_content_block', { block: id });
    navigate(`/blocks/${id}`);
  };

  // Duplicate from the library grid → open the new copy ready to rename/edit.
  const duplicateAndOpen = (id) => {
    const newId = duplicateBlock(id);
    trackClick('duplicate_block', { from: id, to: newId });
    if (newId) navigate(`/blocks/${newId}`);
  };

  // After an AI create flow commits: one block → open it; several → land on the
  // Content Blocks tab filtered to that component so the new blocks are visible.
  const finishBlockCreation = (ids, chip) => {
    setModal(null);
    if (ids.length === 1) {
      navigate(`/blocks/${ids[0]}`);
    } else if (ids.length > 1) {
      setTab('blocks');
      setChip(chip);
    }
  };

  // Commit discovery → bridge accepted amenities into the block model, then
  // surface them on the Content Blocks tab.
  const finishDiscovery = () => {
    completeDiscovery();
    const added = getAmenityState().discovered.filter((a) => a.added);
    addAmenityBlocks(added);
    setModal(null);
    setTab('blocks');
    setChip('amenity');
    setShowSurvey(getMode() !== 'moderated');
  };

  const visibleComponents = COMPONENT_ORDER.filter((c) => chip === 'all' || chip === c);
  const anyBlockResults = visibleComponents.some((c) => blocksByComp[c].filter(matches).length > 0);

  return (
    <Shell
      propertyName="The Ritz-Carlton, Amelia Island"
      propertyCode="AXAM"
      breadcrumbs={['Guest Touchpoints', 'Library']}
    >
      <main style={{ flex: 1, padding: '24px 32px 56px', overflowY: 'auto' }}>
        <div style={{ maxWidth: 1340, margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: 18 }}>
            <h1 style={{ fontSize: 28, fontWeight: 600, margin: 0, letterSpacing: -0.3, color: theme.color.text }}>
              Library for The Ritz-Carlton, Amelia Island{' '}
              <span style={{ color: theme.color.textMuted, fontWeight: 400 }}>(JAXAM)</span>
            </h1>
            <button
              onClick={() => trackClick('change_property')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'transparent', color: theme.color.link, border: 'none', padding: 0, marginTop: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}
            >
              Change Property <ChevronDown />
            </button>
          </div>

          {/* Tabs */}
          <LibraryTabs
            active={tab}
            onSelect={(k) => { setTab(k); trackClick('switch_library_tab', { tab: k }); }}
            counts={{ templates: TEMPLATES.length, blocks: totalBlocks }}
          />

          {/* ──────── TEMPLATES TAB ──────── */}
          {tab === 'templates' && (
            <>
              <p style={{ fontSize: 13.5, color: theme.color.textMuted, margin: '0 0 20px', maxWidth: 680, lineHeight: 1.55 }}>
                Guest Communications are the vehicles your content blocks live in — email, website, in-room entertainment, and more. Open one to manage its versions.
              </p>
              <div style={grid}>
                {TEMPLATES.map((t) => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onOpen={() => {
                      trackClick('open_template', { template: t.id });
                      if (t.id === 'pre-arrival-email') navigate('/versions');
                      else trackClick('manage_channel_template', { template: t.id });
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {/* ──────── CONTENT BLOCKS TAB ──────── */}
          {tab === 'blocks' && (
            <>
              {/* Toolbar: search + create */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ position: 'relative', flex: '0 1 380px', display: 'flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: 12, color: theme.color.textMuted, display: 'flex' }}><SearchIcon /></span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search blocks by name..."
                    style={{ width: '100%', height: 40, padding: '0 12px 0 36px', border: `1px solid ${theme.color.borderStrong}`, borderRadius: theme.radius.sm, fontSize: 14, background: '#FFFFFF', color: theme.color.text, outline: 'none' }}
                  />
                </div>
                <div style={{ marginLeft: 'auto', position: 'relative' }}>
                  <button
                    onClick={() => { trackClick('open_create_new_menu'); setCreateOpen((v) => !v); }}
                    onBlur={() => setTimeout(() => setCreateOpen(false), 150)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#F7F7F7'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', color: theme.color.text, border: `1px solid ${theme.color.borderStrong}`, borderRadius: theme.radius.md, padding: '9px 16px', fontSize: 14, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap', transition: `background ${theme.motion.fast}` }}
                  >
                    <PlusIcon /> Create New <ChevronDown />
                  </button>
                  {createOpen && (
                    <div style={{ position: 'absolute', top: 46, right: 0, width: 300, background: '#FFFFFF', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.overlay, padding: 6, zIndex: 20 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: theme.color.textSubtle, letterSpacing: 0.5, textTransform: 'uppercase', padding: '8px 10px 6px' }}>Create New · AI-assisted</div>
                      <CreateMenuItem
                        title="Create New Amenity"
                        desc="Discover amenities from your website with AI."
                        onMouseDown={startAmenityCreation}
                      />
                      <CreateMenuItem
                        title="Create New Text Block"
                        desc="Draft on-brand copy from your website with AI."
                        onMouseDown={startTextCreation}
                      />
                      <CreateMenuItem
                        title="Create New Image Block"
                        desc="Find the right image from your website with AI."
                        onMouseDown={startImageCreation}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Filter chips + facets */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 26, flexWrap: 'wrap' }}>
                <Chip label="All" count={totalBlocks} active={chip === 'all'} onClick={() => setChip('all')} />
                {COMPONENT_ORDER.map((c) => (
                  <Chip key={c} label={COMPONENTS[c].name} count={blocksByComp[c].length} active={chip === c} onClick={() => setChip(c)} />
                ))}
                <div style={{ width: 1, height: 22, background: theme.color.borderStrong, margin: '0 2px' }} />
                <FacetSelect
                  label="Category"
                  value={category}
                  onChange={setCategory}
                  options={[{ label: 'All categories', value: null }, ...AMENITY_CATEGORIES.map((c) => ({ label: c, value: c }))]}
                />
                <FacetSelect
                  label="Audience"
                  value={audience}
                  onChange={setAudience}
                  options={[{ label: 'All audiences', value: null }, { label: 'RC Club', value: 'rc-club' }, { label: 'Beach', value: 'beach' }]}
                />
                <FacetSelect
                  label="Tag"
                  value={tag}
                  onChange={setTag}
                  options={[{ label: 'All tags', value: null }, ...BLOCK_TAGS.map((t) => ({ label: t, value: t }))]}
                />
              </div>

              {!anyBlockResults ? (
                <div style={{ fontSize: 13.5, color: theme.color.textSubtle, padding: '16px 4px' }}>No blocks match your filters.</div>
              ) : (
                visibleComponents.map((c) => (
                  <ComponentSection key={c} componentId={c} blocks={blocksByComp[c].filter(matches)} onOpen={openBlock} onDuplicate={duplicateAndOpen} />
                ))
              )}
            </>
          )}
        </div>
      </main>

      {/* Amenity creation flow (Audience → Guide AI → Review) */}
      {modal === 'audience' && (
        <AudienceLibraryModal
          onCancel={() => setModal(null)}
          onPick={(item) => { setDiscoveryAudience(item); setModal('guide'); }}
        />
      )}
      {modal === 'guide' && (
        <GuideAIModal onCancel={() => setModal(null)} onBack={() => setModal('audience')} onNext={() => setModal('review')} />
      )}
      {modal === 'review' && (
        <ReviewAmenitiesModal onCancel={() => setModal(null)} onBack={() => setModal('guide')} onDone={finishDiscovery} />
      )}

      {/* AI-assisted text / image block creation */}
      {modal === 'create-text' && (
        <CreateBlockModal kind="text" onCancel={() => setModal(null)} onCreated={finishBlockCreation} />
      )}
      {modal === 'create-image' && (
        <CreateBlockModal kind="image" onCancel={() => setModal(null)} onCreated={finishBlockCreation} />
      )}

      {showSurvey && (
        <MicroSurvey
          onAnswer={(label) => trackSurveyResponse('Amenity generation — how did that feel?', label)}
          onDismiss={() => setShowSurvey(false)}
        />
      )}
    </Shell>
  );
}
