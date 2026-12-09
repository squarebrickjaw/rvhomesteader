import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Download,
  Feather,
  Lock,
  LogIn,
  LogOut,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AUTHORIZED_WRITER_EMAIL,
  auth,
  publishCopyBundle,
  signInWriterWithGoogle,
  signOutWriter,
} from '../firebase';
import {
  findMissingPlaceholderTokens,
  flattenBaselineCopy,
  getCopy,
  getDraftCopyOverrides,
  getEffectiveCopyOverrides,
  getPublishedCopyOverrides,
  getValueAtPath,
  setDraftCopyOverrides,
  setPublishedCopyOverrides,
  setSparsePathValue,
  t,
  type CopyOverrideMap,
} from '../i18n';

export const DRAFT_STORAGE_KEY = 'jt_copy_draft_v1';

interface WriterStudioModalProps {
  open: boolean;
  onClose: () => void;
  cloudRevision: number | null;
  onCloudRevisionChange: (rev: number | null) => void;
  onNotify: (msg: string) => void;
}

export const WriterStudioModal: React.FC<WriterStudioModalProps> = ({
  open,
  onClose,
  cloudRevision,
  onCloudRevisionChange,
  onNotify,
}) => {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [modifiedOnly, setModifiedOnly] = useState(false);
  const [draftOverrides, setLocalDraftState] = useState<CopyOverrideMap>(() => getDraftCopyOverrides());
  const publishedOverrides = getPublishedCopyOverrides();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (open) {
      setLocalDraftState(getDraftCopyOverrides());
    }
  }, [open]);

  const entries = useMemo(() => flattenBaselineCopy(), []);
  const sections = useMemo(() => Array.from(new Set(entries.map((e) => e.section))), [entries]);

  const effectiveOverrides = useMemo(() => getEffectiveCopyOverrides(), [draftOverrides, publishedOverrides]);

  const tokenErrorPaths = useMemo(() => {
    const errors = new Map<string, string[]>();
    for (const entry of entries) {
      if (entry.tokens.length === 0) continue;
      const candidate =
        getValueAtPath(draftOverrides, entry.path) ?? getValueAtPath(publishedOverrides, entry.path);
      if (typeof candidate === 'string') {
        const missing = findMissingPlaceholderTokens(entry.baseline, candidate);
        if (missing.length > 0) {
          errors.set(entry.path, missing);
        }
      }
    }
    return errors;
  }, [entries, draftOverrides, publishedOverrides]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (sectionFilter !== 'ALL' && entry.section !== sectionFilter) return false;
      const draftVal = getValueAtPath(draftOverrides, entry.path);
      const pubVal = getValueAtPath(publishedOverrides, entry.path);
      const isModified = draftVal !== undefined || pubVal !== undefined;
      if (modifiedOnly && !isModified) return false;
      if (!q) return true;
      const currentVal = draftVal ?? pubVal ?? entry.baseline;
      return (
        entry.path.toLowerCase().includes(q) ||
        entry.baseline.toLowerCase().includes(q) ||
        currentVal.toLowerCase().includes(q)
      );
    });
  }, [entries, sectionFilter, modifiedOnly, searchQuery, draftOverrides, publishedOverrides]);

  if (!open) return null;

  const copy = getCopy();
  const wCopy = copy.writer;

  const signedInEmail = user?.email?.toLowerCase() ?? null;
  const isAuthorizedEditor = Boolean(user && user.emailVerified && signedInEmail === AUTHORIZED_WRITER_EMAIL);

  const persistDrafts = (nextDrafts: CopyOverrideMap) => {
    setLocalDraftState(nextDrafts);
    setDraftCopyOverrides(nextDrafts);
    try {
      if (Object.keys(nextDrafts).length === 0) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } else {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(nextDrafts));
      }
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleEditKey = (path: string, value: string, baseline: string) => {
    const pubVal = getValueAtPath(publishedOverrides, path);
    const compareTarget = pubVal ?? baseline;
    const nextDraft = setSparsePathValue(draftOverrides, path, value, compareTarget);
    persistDrafts(nextDraft);
  };

  const handleRevertKey = (path: string, baseline: string) => {
    const pubVal = getValueAtPath(publishedOverrides, path);
    const nextDraft = setSparsePathValue(draftOverrides, path, baseline, pubVal ?? baseline);
    persistDrafts(nextDraft);
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWriterWithGoogle();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Google sign-in cancelled or failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutWriter();
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!isAuthorizedEditor) return;
    if (tokenErrorPaths.size > 0) {
      onNotify('Fix missing placeholder {tokens} highlighted in red before publishing.');
      return;
    }
    setPublishBusy(true);
    try {
      let cleaned = getEffectiveCopyOverrides();
      for (const entry of entries) {
        const val = getValueAtPath(cleaned, entry.path);
        if (val === entry.baseline) {
          cleaned = setSparsePathValue(cleaned, entry.path, entry.baseline, entry.baseline);
        }
      }
      const bundle = await publishCopyBundle(cleaned, cloudRevision);
      setPublishedCopyOverrides(bundle.overrides);
      persistDrafts({});
      onCloudRevisionChange(bundle.revision);
      onNotify(`Published live script revision ${bundle.revision} to Firestore.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to publish copy to Firestore.');
    } finally {
      setPublishBusy(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(effectiveOverrides, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `joshua_tree_script_overrides_rev${cloudRevision ?? 0}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported script override JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        onNotify('Override JSON must be a nested key-value object.');
        return;
      }
      persistDrafts(parsed as CopyOverrideMap);
      onNotify('Loaded script overrides into local draft preview.');
    } catch {
      onNotify('Could not parse imported JSON file.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="writer-studio-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C241E]/75 backdrop-blur-xs p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl h-[90vh] bg-[#FCF9F4] border border-[#2C241E]/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#2C241E]">
        {/* Header Bar */}
        <header className="px-5 py-3.5 bg-[#2C241E] text-[#FCF9F4] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Feather className="w-5 h-5 text-[#FCD34D] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="writer-studio-title" className="font-display text-lg font-semibold leading-tight">
                {wCopy.title}
              </h2>
              <p className="text-[11px] text-[#E4D1B4]">{wCopy.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!user ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignIn}
                className="px-3 py-1.5 rounded-lg bg-[#C85A32] hover:bg-[#AE4B27] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t(wCopy.signInBtn, { email: AUTHORIZED_WRITER_EMAIL })}</span>
              </button>
            ) : isAuthorizedEditor ? (
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#3A7D5C] text-white text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t(wCopy.signedInAs, { email: user.email ?? AUTHORIZED_WRITER_EMAIL })}</span>
                </span>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSignOut}
                  className="px-2.5 py-1 rounded-lg bg-[#FCF9F4]/15 hover:bg-[#FCF9F4]/25 text-xs font-medium flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{wCopy.signOutBtn}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#B91C1C] text-white text-xs font-medium flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {t(wCopy.wrongAccountWarn, {
                      actual: user.email ?? 'unverified',
                      expected: AUTHORIZED_WRITER_EMAIL,
                    })}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSignOut}
                  className="px-2.5 py-1 rounded-lg bg-[#FCF9F4]/15 hover:bg-[#FCF9F4]/25 text-xs font-medium"
                >
                  {wCopy.signOutBtn}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#FCF9F4]/10 hover:bg-[#FCF9F4]/20 text-[#FCF9F4]"
              aria-label="Close Writer Studio"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Toolbar & Cloud Publish Strip */}
        <div className="px-5 py-2.5 bg-[#EAE0D0] border-b border-[#2C241E]/15 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#FCF9F4] border border-[#2C241E]/15 font-mono text-[11px]">
              {cloudRevision ? t(wCopy.revLabel, { rev: cloudRevision }) : wCopy.noCloudYet}
            </span>
            <span className="text-[#6E5D4F]">{wCopy.saveDraftHint}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleExportJson}
              className="px-2.5 py-1 rounded-lg bg-[#FCF9F4] hover:bg-[#F5EFE6] border border-[#2C241E]/15 font-medium flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{wCopy.exportJsonBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg bg-[#FCF9F4] hover:bg-[#F5EFE6] border border-[#2C241E]/15 font-medium flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{wCopy.importJsonBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                persistDrafts({});
                onNotify('Cleared local script drafts.');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#FCF9F4] hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#B91C1C]/25 font-medium flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{wCopy.resetDraftBtn}</span>
            </button>
            <button
              type="button"
              disabled={!isAuthorizedEditor || publishBusy || tokenErrorPaths.size > 0}
              onClick={handlePublish}
              className="px-3 py-1 rounded-lg bg-[#3A7D5C] hover:bg-[#2E6349] disabled:opacity-45 text-white font-semibold flex items-center gap-1.5"
            >
              <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{publishBusy ? wCopy.publishingBtn : wCopy.publishBtn}</span>
            </button>
          </div>
        </div>

        {/* Search & Section Filter Bar */}
        <div className="px-5 py-2.5 bg-[#F5EFE6] border-b border-[#2C241E]/10 flex flex-wrap items-center gap-2.5 text-xs shrink-0">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#6E5D4F] absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={wCopy.searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#FCF9F4] border border-[#2C241E]/20 text-xs focus:outline-none focus:ring-2 focus:ring-[#3A7D5C]"
            />
          </div>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#FCF9F4] border border-[#2C241E]/20 text-xs font-medium"
            aria-label="Filter script section"
          >
            <option value="ALL">{wCopy.allSections}</option>
            {sections.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FCF9F4] border border-[#2C241E]/20 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={modifiedOnly}
              onChange={(e) => setModifiedOnly(e.target.checked)}
              className="accent-[#C85A32]"
            />
            <span>{wCopy.modifiedOnly}</span>
          </label>

          <span className="font-mono text-[11px] text-[#6E5D4F] ml-auto">
            {t(wCopy.loadBaselineNote, { shown: filteredEntries.length, total: entries.length })}
          </span>
        </div>

        {/* Editable String Keys */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-2.5 bg-[#F5EFE6]/50">
          {filteredEntries.map((entry) => {
            const draftVal = getValueAtPath(draftOverrides, entry.path);
            const pubVal = getValueAtPath(publishedOverrides, entry.path);
            const currentVal = draftVal ?? pubVal ?? entry.baseline;
            const missingTokens = tokenErrorPaths.get(entry.path);
            const isDraft = draftVal !== undefined;
            const isPub = pubVal !== undefined && !isDraft;
            const isMultiline = entry.baseline.length > 75 || currentVal.length > 75;

            return (
              <div
                key={entry.path}
                className={`p-3 rounded-xl border bg-[#FCF9F4] space-y-1.5 ${
                  missingTokens ? 'border-[#B91C1C]' : isDraft ? 'border-[#C85A32]/60' : 'border-[#2C241E]/12'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <code className="text-[11px] font-mono font-semibold text-[#2C241E]">{entry.path}</code>
                    {isDraft && (
                      <span className="px-1.5 py-0.5 rounded bg-[#C85A32]/15 text-[#C85A32] text-[10px] font-semibold">
                        {wCopy.draftBadge}
                      </span>
                    )}
                    {isPub && (
                      <span className="px-1.5 py-0.5 rounded bg-[#3A7D5C]/15 text-[#2E6349] text-[10px] font-semibold">
                        {wCopy.publishedBadge}
                      </span>
                    )}
                    {entry.tokens.length > 0 && (
                      <span className="text-[10px] font-mono text-[#6E5D4F]">
                        Tokens: {entry.tokens.map((tok) => `{${tok}}`).join(' ')}
                      </span>
                    )}
                  </div>

                  {currentVal !== entry.baseline && (
                    <button
                      type="button"
                      onClick={() => handleRevertKey(entry.path, entry.baseline)}
                      className="px-2 py-0.5 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] text-[11px] font-medium flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>{wCopy.revertKeyBtn}</span>
                    </button>
                  )}
                </div>

                {isMultiline ? (
                  <textarea
                    rows={2}
                    value={currentVal}
                    onChange={(e) => handleEditKey(entry.path, e.target.value, entry.baseline)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#F5EFE6]/70 border border-[#2C241E]/15 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C85A32]"
                  />
                ) : (
                  <input
                    type="text"
                    value={currentVal}
                    onChange={(e) => handleEditKey(entry.path, e.target.value, entry.baseline)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#F5EFE6]/70 border border-[#2C241E]/15 text-xs focus:outline-none focus:ring-2 focus:ring-[#C85A32]"
                  />
                )}

                {missingTokens && (
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B91C1C]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t(wCopy.tokenWarning, { tokens: missingTokens.map((x) => `{${x}}`).join(', ') })}</span>
                  </div>
                )}

                {currentVal !== entry.baseline && (
                  <div className="text-[11px] text-[#6E5D4F] truncate">
                    <span className="font-semibold">Baseline:</span> {entry.baseline}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
