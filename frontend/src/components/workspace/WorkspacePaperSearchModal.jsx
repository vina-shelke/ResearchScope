import React, { useState, useEffect } from 'react';
import { fetchPapers, savePaperToWorkspace } from '../../api/client';
import { useToast } from '../Toast';
import { 
  IconSearch, 
  IconPlus, 
  IconCheck, 
  IconClose, 
  IconBookmark, 
  IconExternalLink,
  IconPaper
} from '../Icons';

export default function WorkspacePaperSearchModal({
  isOpen,
  onClose,
  projects = [],
  onPaperSaved,
  onOpenFullCatalog
}) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [savedIds, setSavedIds] = useState(new Set());
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setLoading(false);
      setSavedIds(new Set());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const data = await fetchPapers({ q: query.trim(), size: 10 });
      setResults(data.content || []);
    } catch (err) {
      console.error('Failed to search papers:', err);
      toast.error('Failed to search academic literature.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSave = async (paper) => {
    setSavingId(paper.id);
    try {
      const selectedProject = projects.find(p => String(p.id) === String(selectedProjectId));
      const collectionName = selectedProject ? selectedProject.title : 'Main Reading List';

      await savePaperToWorkspace({
        paperId: paper.id,
        collectionName,
        notes: `Imported via Quick Action search: "${query}"`
      });

      setSavedIds(prev => new Set(prev).add(paper.id));
      toast.success(`Saved "${paper.title.substring(0, 35)}..." to ${collectionName}.`);

      if (onPaperSaved) {
        onPaperSaved(paper, collectionName);
      }
    } catch (err) {
      console.error('Failed to save paper to workspace:', err);
      toast.error('Failed to save paper to workspace.');
    } finally {
      setSavingId(null);
    }
  };

  const quickKeywords = [
    'Transformer Architectures',
    'Reinforcement Learning',
    'CRISPR Gene Editing',
    'Diffusion Models',
    'Zero-Shot Transfer',
    'Quantum Algorithms'
  ];

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1150 }}>
      <div
        className="modal-card"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '740px',
          width: '94%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-modal)',
          border: '1px solid var(--border-color)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '18px 24px 14px 24px',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                backgroundColor: 'rgba(59, 130, 246, 0.12)',
                color: 'var(--accent)'
              }}>
                <IconSearch size={14} />
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Quick Workspace Discovery
              </span>
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
              Find & Bookmark Papers to Workspace
            </h3>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Search multi-provider academic literature and add papers directly to your reading tracker without leaving your workspace.
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            title="Close"
          >
            <IconClose size={14} />
          </button>
        </div>

        {/* Search Controls Strip */}
        <div style={{
          padding: '16px 24px',
          backgroundColor: 'var(--bg-main)',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: '1 1 260px', minWidth: 0, height: '40px', fontSize: '13px' }}
              placeholder="Enter research topic, keyword, or paper title..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />

            {projects.length > 0 && (
              <select
                className="form-input"
                style={{ width: 'auto', minWidth: '150px', height: '40px', fontSize: '12px', padding: '0 10px', cursor: 'pointer' }}
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                title="Choose research project to assign saved papers"
              >
                <option value="">Reading List (Default)</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    Project: {p.title}
                  </option>
                ))}
              </select>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ height: '40px', padding: '0 18px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              disabled={loading || !query.trim()}
            >
              <IconSearch size={14} />
              <span>{loading ? 'Searching...' : 'Find Papers'}</span>
            </button>
          </form>

          {/* Quick Keyword Suggestions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-subtle)', fontWeight: 600 }}>Try searching:</span>
            {quickKeywords.map(kw => (
              <button
                key={kw}
                type="button"
                className="tag"
                style={{ cursor: 'pointer', fontSize: '10.5px' }}
                onClick={() => {
                  setQuery(kw);
                  fetchPapers({ q: kw, size: 10 })
                    .then(data => setResults(data.content || []))
                    .catch(() => {});
                }}
              >
                {kw}
              </button>
            ))}
          </div>
        </div>

        {/* Results List */}
        <div style={{ padding: '16px 24px', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
              <div style={{
                display: 'inline-block',
                width: '24px',
                height: '24px',
                border: '3px solid var(--border-color)',
                borderTopColor: 'var(--accent)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                marginBottom: '10px'
              }} />
              <div style={{ fontSize: '13.5px' }}>Retrieving publications from OpenAlex & Semantic Scholar...</div>
            </div>
          ) : results.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              backgroundColor: 'var(--bg-main)',
              borderRadius: 'var(--radius-sm)',
              border: '1px dashed var(--border-color)',
              color: 'var(--text-muted)'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 10px auto',
                color: 'var(--text-muted)'
              }}>
                <IconSearch size={18} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                {query.trim() ? `No papers found for "${query}"` : 'Search Academic Literature'}
              </div>
              <p style={{ fontSize: '12.5px', margin: 0, maxWidth: '420px', margin: '0 auto' }}>
                {query.trim()
                  ? 'Try broadening your search keywords or checking spelling.'
                  : 'Type a research topic above or click one of the suggested keywords to instantly preview and save papers into your workspace.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Found {results.length} Publications
              </div>

              {results.map(paper => {
                const isSaved = savedIds.has(paper.id);
                const isSaving = savingId === paper.id;
                const authors = paper.authors?.slice(0, 3).map(a => a.name).join(', ');

                return (
                  <div
                    key={paper.id}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: 'var(--bg-main)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                      transition: 'border-color 0.15s ease'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)', lineHeight: '1.4', wordBreak: 'break-word' }}>
                        {paper.title}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', wordBreak: 'break-word' }}>
                        {authors}{paper.authors?.length > 3 ? ' et al.' : ''} • {paper.publicationYear || 'n.d.'} • {paper.venue || 'Publication'}
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="tag" style={{ fontSize: '10px' }}>
                          {paper.citationCount || 0} citations
                        </span>
                        {paper.isOpenAccess && (
                          <span className="tag tag-accent" style={{ fontSize: '10px' }}>
                            Open Access
                          </span>
                        )}
                        <span style={{ fontSize: '10px', color: 'var(--text-subtle)' }}>
                          Source: {paper.sourceProvider || 'OpenAlex'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={isSaved ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
                      style={{ flexShrink: 0, fontSize: '11.5px', padding: '4px 12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      onClick={() => handleQuickSave(paper)}
                      disabled={isSaved || isSaving}
                    >
                      {isSaved ? (
                        <>
                          <IconCheck size={12} />
                          <span>Added</span>
                        </>
                      ) : isSaving ? (
                        <span>Saving...</span>
                      ) : (
                        <>
                          <IconPlus size={12} />
                          <span>Save to Workspace</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 24px',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface-elevated)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          fontSize: '12px',
          color: 'var(--text-muted)'
        }}>
          <div>
            Need advanced facet filters or boolean queries?
            {onOpenFullCatalog && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullCatalog();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginLeft: '6px',
                  textDecoration: 'underline'
                }}
              >
                Open Full Catalog Explorer →
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
