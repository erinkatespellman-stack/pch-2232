import { useSyncExternalStore } from 'react';
import { SEED_BLOCKS, TEMPLATES, COMPONENT_ORDER } from '../content/blocks';

// Holds the live content blocks. This is the single source of truth: every
// template version references blocks by id, so editing a block here propagates
// to every template that carries it. Templates themselves (the compositions)
// are static in this prototype — only block *content* is editable.

// A template version's membership list is keyed "templateId/versionId".
function versionKey(templateId, versionId) {
  return `${templateId}/${versionId}`;
}

function freshState() {
  // Deep-ish clone so edits never mutate the seed module.
  const blocks = {};
  for (const id of Object.keys(SEED_BLOCKS)) {
    const b = SEED_BLOCKS[id];
    blocks[id] = { ...b, values: { ...b.values } };
  }
  // Template membership is mutable (blocks can be published/unpublished to
  // versions), so it lives in state rather than the static TEMPLATES seed.
  const versions = {};
  for (const t of TEMPLATES) {
    for (const v of t.versions) {
      versions[versionKey(t.id, v.id)] = [...v.blockRefs];
    }
  }
  return { blocks, versions };
}

let state = freshState();
const listeners = new Set();

function notify() {
  for (const l of listeners) l();
}

export function getBlockState() {
  return state;
}

// ── Selectors ───────────────────────────────────────────────────────────────

export function getBlock(id) {
  return state.blocks[id];
}

export function getAllBlocks() {
  return Object.values(state.blocks);
}

export function getBlocksByComponent(componentId) {
  return getAllBlocks().filter((b) => b.componentId === componentId);
}

// Components in display order, each with its blocks attached.
export function getBlocksGrouped() {
  return COMPONENT_ORDER.map((componentId) => ({
    componentId,
    blocks: getBlocksByComponent(componentId),
  }));
}

// Every (template, version) pair that references a given block — powers the
// "Used in" panel and the "Used in N" counts on block cards.
export function getUsage(blockId) {
  const usage = [];
  for (const t of TEMPLATES) {
    for (const v of t.versions) {
      const refs = state.versions[versionKey(t.id, v.id)] || [];
      if (refs.includes(blockId)) {
        usage.push({
          templateId: t.id,
          templateName: t.name,
          kind: t.kind,
          versionId: v.id,
          versionName: v.name,
        });
      }
    }
  }
  return usage;
}

export function getUsageCount(blockId) {
  return getUsage(blockId).length;
}

// Resolve a template version's refs into live block objects (in ref order).
export function resolveVersion(templateId, versionId) {
  const template = TEMPLATES.find((t) => t.id === templateId);
  if (!template) return null;
  const version = template.versions.find((v) => v.id === versionId);
  if (!version) return null;
  const refs = state.versions[versionKey(templateId, versionId)] || [];
  return {
    ...version,
    blocks: refs.map((id) => state.blocks[id]).filter(Boolean),
  };
}

// All template versions (flat), for publish controls. Reads structure from the
// static TEMPLATES seed; membership lives in state.versions.
export function getAllVersions() {
  const out = [];
  for (const t of TEMPLATES) {
    for (const v of t.versions) {
      out.push({ templateId: t.id, templateName: t.name, kind: t.kind, versionId: v.id, versionName: v.name });
    }
  }
  return out;
}

// Map a resolved template version into the { hero, body, amenities } shape that
// EmailPreview renders. This is the bridge that lets the email editor render
// straight from content blocks — edit a block and the email updates live.
export function resolveEmailContent(templateId, versionId) {
  const resolved = resolveVersion(templateId, versionId);
  if (!resolved) return null;
  const hero = resolved.blocks.find((b) => b.componentId === 'hero');
  const body = resolved.blocks.find((b) => b.componentId === 'body-copy');
  const amenities = resolved.blocks.filter((b) => b.componentId === 'amenity');
  return {
    hero: hero ? hero.values : null,
    body: body ? body.values.text : '',
    amenities: {
      title: 'Curate an Extraordinary Stay',
      items: amenities.map((b) => ({
        title: b.values.title,
        body: b.values.description,
        image: b.values.image,
      })),
    },
  };
}

// ── Mutations ─────────────────────────────────────────────────────────────

export function updateBlockTags(id, tags) {
  const block = state.blocks[id];
  if (!block) return;
  state = { ...state, blocks: { ...state.blocks, [id]: { ...block, tags } } };
  notify();
}

export function renameBlock(id, name) {
  const block = state.blocks[id];
  if (!block || !name.trim()) return;
  state = {
    ...state,
    blocks: { ...state.blocks, [id]: { ...block, name: name.trim() } },
  };
  notify();
}

export function updateBlockValues(id, patch) {
  const block = state.blocks[id];
  if (!block) return;
  state = {
    ...state,
    blocks: {
      ...state.blocks,
      [id]: { ...block, values: { ...block.values, ...patch } },
    },
  };
  notify();
}

export function updateBlockValue(id, key, value) {
  updateBlockValues(id, { [key]: value });
}

// Insert a brand-new block (created via the AI "Create New …" flows). Returns the
// generated id so the caller can navigate straight to the block's detail page.
let createdSeq = 0;
export function addBlock({ componentId, name, values, category, target, tags }) {
  createdSeq += 1;
  const slug =
    String(name || componentId)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32) || 'block';
  const id = `${componentId}-${slug}-${createdSeq}`;
  const block = {
    id,
    componentId,
    name,
    tags: tags || [],
    values: { ...values },
    ...(category ? { category } : {}),
    ...(target ? { target } : {}),
  };
  state = { ...state, blocks: { ...state.blocks, [id]: block } };
  notify();
  return id;
}

// Duplicate an existing block into a new, independent, editable copy. The copy
// starts in no templates — the user renames/edits it, then publishes it where
// they want. Returns the new id so the caller can open it.
export function duplicateBlock(id) {
  const src = state.blocks[id];
  if (!src) return null;
  return addBlock({
    componentId: src.componentId,
    name: `${src.name} (Copy)`,
    tags: src.tags || [],
    values: src.values,
    category: src.category,
    target: src.target,
  });
}

// ── Publish: add / remove a block from a template version ───────────────────

export function addBlockToVersion(blockId, templateId, versionId) {
  const key = versionKey(templateId, versionId);
  const refs = state.versions[key] || [];
  if (refs.includes(blockId)) return;
  state = { ...state, versions: { ...state.versions, [key]: [...refs, blockId] } };
  notify();
}

export function removeBlockFromVersion(blockId, templateId, versionId) {
  const key = versionKey(templateId, versionId);
  const refs = state.versions[key] || [];
  if (!refs.includes(blockId)) return;
  state = { ...state, versions: { ...state.versions, [key]: refs.filter((r) => r !== blockId) } };
  notify();
}

export function toggleBlockInVersion(blockId, templateId, versionId) {
  const refs = state.versions[versionKey(templateId, versionId)] || [];
  if (refs.includes(blockId)) removeBlockFromVersion(blockId, templateId, versionId);
  else addBlockToVersion(blockId, templateId, versionId);
}

// Bridge: turn amenities discovered through the AI "Create New Amenity" flow
// into real Amenity content blocks, so they live in the Content Blocks library
// and are editable like any other block. Idempotent by id.
export function addAmenityBlocks(amenities) {
  const next = { ...state.blocks };
  let changed = false;
  for (const a of amenities) {
    const id = `amenity-disc-${a.key}`;
    if (next[id]) continue;
    next[id] = {
      id,
      componentId: 'amenity',
      name: a.name,
      category: a.category,
      target: a.target,
      values: {
        image: a.image,
        title: a.name,
        description: a.description || '',
        ctaLabel: 'Learn More',
        ctaUrl: '',
      },
    };
    changed = true;
  }
  if (!changed) return;
  state = { ...state, blocks: next };
  notify();
}

export function resetBlocks() {
  state = freshState();
  notify();
}

// ── Subscription ─────────────────────────────────────────────────────────

function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useBlockState() {
  return useSyncExternalStore(subscribe, getBlockState, getBlockState);
}
