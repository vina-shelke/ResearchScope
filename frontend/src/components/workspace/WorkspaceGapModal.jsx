import React, { useState, useEffect } from 'react';
import { fetchResearchGaps, saveGapAnalysis } from '../../api/client';
import { useToast } from '../Toast';
import { 
  IconGaps, 
  IconPlus, 
  IconCheck, 
  IconClose, 
  IconSparkles 
} from '../Icons';

export default function WorkspaceGapModal({
  isOpen,
  onClose,
  onGapSaved,
  onOpenFullGaps
}) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savedGapIds, setSavedGapIds] = useState(new Set());
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setAnalysis(null);
      setLoading(false);
      setSavedGapIds(new Set());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleScan = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const data = await fetchResearchGaps(query.trim(), 20);
      setAnalysis(data);
    } catch (err) {
      console.error('Failed to analyze research gaps:', err);
      toast.error('Failed to discover research gaps.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGap = async (gap, idx) => {
    const key = gap.id || idx;
    setSavingId(key);
    try {
      await saveGapAnalysis({
        topicQuery: query.trim(),
        gapsDataJson: JSON.stringify(gap)
      });
      setSavedGapIds(prev => new Set(prev).add(key));
      toast.success(`Saved gap "${(gap.title || 'Research Gap').substring(0, 35)}..." to workspace.`);
      if (onGapSaved) onGapSaved();
    } catch (err) {
      console.error('Failed to save gap:', err);
      toast.error('Failed to save research gap analysis.');
    } finally {
      setSavingId(null);
    }
  };

  const sampleTopics = [
    'Adversarial Robustness in LLMs',
    'Quantum Key Distribution Networks',
    'AI in Oncology Diagnostics',
    'Explainable Multi-Agent Systems'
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
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'var(--accent-light)',
                color: 'var(--accent)'
              }}>
                <IconGaps size={14} />
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                In-Workspace Gap Scanner
              </span>
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
              Discover & Save Candidate Research Gaps
            </h3>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Detect unexplored avenues, methodological voids, and frontier questions without leaving your workspace.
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

        {/* Search Strip */}
        <div style={{
          padding: '16px 24px',
          backgroundColor: 'var(--bg-main)',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <form onSubmit={handleScan} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: '1 1 280px', minWidth: 0, height: '40px', fontSize: '13px' }}
              placeholder="Enter research field to detect white spaces (e.g. Robustness in LLMs)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />

            <button
              type="submit"
              className="btn btn-primary"
              style={{ height: '40px', padding: '0 18px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              disabled={loading || !query.trim()}
            >
              <IconGaps size={14} />
              <span>{loading ? 'Analyzing...' : 'Scan Gaps'}</span>
            </button>
          </form>

          {/* Quick topic suggestions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-subtle)', fontWeight: 600 }}>Suggested domains:</span>
            {sampleTopics.map(topic => (
              <button
                key={topic}
                type="button"
                className="tag"
                style={{ cursor: 'pointer', fontSize: '10.5px' }}
                onClick={() => {
                  setQuery(topic);
                  fetchResearchGaps(topic, 20)
                    .then(data => setAnalysis(data))
                    .catch(() => {});
                }}
              >
                {topic}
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
              <div style={{ fontSize: '13.5px' }}>Clustering literature vectors & extracting underexplored white spaces...</div>
            </div>
          ) : !analysis ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              backgroundColor: 'var(--bg-main)',
              borderRadius: 'var(--radius-sm)',
              border: '1px dashed var(--border-color)',
              color: 'var(--text-muted)'
            }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                No active gap scan
              </div>
              <p style={{ fontSize: '12.5px', margin: 0, maxWidth: '420px', margin: '0 auto' }}>
                Enter a topic above to analyze literature density, thematic clusters, and candidate research voids.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
                  Candidate Gaps for "{analysis.topicQuery}" ({analysis.gapCandidates?.length || 0})
                </span>
                <span className="tag" style={{ fontSize: '10.5px' }}>
                  {analysis.totalPapersAnalyzed || 0} Papers Evaluated
                </span>
              </div>

              {(analysis.gapCandidates || []).map((gap, idx) => {
                const key = gap.id || idx;
                const isSaved = savedGapIds.has(key);
                const isSaving = savingId === key;

                return (
                  <div
                    key={key}
                    style={{
                      padding: '14px 16px',
                      backgroundColor: 'var(--bg-main)',
                      border: '1px solid var(--border-color)',
                      borderLeft: '4px solid var(--accent)',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span className="tag" style={{ fontSize: '10px' }}>
                          Gap #{idx + 1}
                        </span>
                        <span className="tag tag-accent" style={{ fontSize: '10px' }}>
                          {gap.identificationMethod || 'Methodological Imbalance'}
                        </span>
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', lineHeight: '1.4', wordBreak: 'break-word' }}>
                        {gap.title}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.5', wordBreak: 'break-word' }}>
                        {gap.explanation || gap.description}
                      </div>
                    </div>

                    <button
                      type="button"
                      className={isSaved ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
                      style={{ flexShrink: 0, fontSize: '11.5px', padding: '4px 12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      onClick={() => handleSaveGap(gap, idx)}
                      disabled={isSaved || isSaving}
                    >
                      {isSaved ? (
                        <>
                          <IconCheck size={12} />
                          <span>Saved</span>
                        </>
                      ) : isSaving ? (
                        <span>Saving...</span>
                      ) : (
                        <>
                          <IconPlus size={12} />
                          <span>Save Gap</span>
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
            Need multi-dimensional methodology distributions and supporting evidence?
            {onOpenFullGaps && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullGaps();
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
                Open Full Research Gap Explorer →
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
