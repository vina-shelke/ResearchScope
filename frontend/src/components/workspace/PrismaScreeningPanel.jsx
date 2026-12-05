import React, { useState, useMemo } from 'react';
import { IconCheck, IconClose, IconDownload, IconExternalLink } from '../Icons';

const EXCLUSION_REASONS = [
  'Out of Scope',
  'Duplicate Record',
  'Wrong Population / Domain',
  'Insufficient Empirical Data',
  'Non-Peer-Reviewed / Commentary',
  'Full Text Unavailable'
];

export default function PrismaScreeningPanel({
  papers = [],
  onUpdateScreening,
  onSelectPaper,
  markdownUrl
}) {
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [reasonDrafts, setReasonDrafts] = useState({});

  const stats = useMemo(() => {
    const identified = papers.length;
    const included = papers.filter(p => (p.screeningStatus || 'UNSCREENED').toUpperCase() === 'INCLUDED').length;
    const excluded = papers.filter(p => (p.screeningStatus || 'UNSCREENED').toUpperCase() === 'EXCLUDED').length;
    const maybe = papers.filter(p => (p.screeningStatus || 'UNSCREENED').toUpperCase() === 'MAYBE').length;
    const unscreened = papers.filter(p => !p.screeningStatus || p.screeningStatus.toUpperCase() === 'UNSCREENED').length;
    const screened = identified - unscreened;

    const reasons = {};
    papers.forEach(p => {
      if ((p.screeningStatus || '').toUpperCase() === 'EXCLUDED') {
        const r = p.exclusionReason || 'Unspecified reason';
        reasons[r] = (reasons[r] || 0) + 1;
      }
    });

    return { identified, screened, unscreened, included, excluded, maybe, reasons };
  }, [papers]);

  const filteredPapers = useMemo(() => {
    if (filterStatus === 'ALL') return papers;
    return papers.filter(p => (p.screeningStatus || 'UNSCREENED').toUpperCase() === filterStatus);
  }, [papers, filterStatus]);

  const handleSetDecision = (paperId, screeningStatus, reason = '') => {
    if (onUpdateScreening) {
      onUpdateScreening(paperId, {
        screeningStatus,
        exclusionReason: screeningStatus === 'EXCLUDED' ? (reason || reasonDrafts[paperId] || 'Out of Scope') : ''
      });
    }
  };

  const handleDownloadPrismaSummary = () => {
    const lines = [
      '# PRISMA 2020 Screening Flow Summary',
      '',
      `- Records Identified in Workspace: ${stats.identified}`,
      `- Records Screened: ${stats.screened} (${stats.unscreened} pending)`,
      `- Studies Included: ${stats.included}`,
      `- Studies Marked Maybe / Review: ${stats.maybe}`,
      `- Studies Excluded: ${stats.excluded}`,
      '',
      '## Exclusion Reasons Breakdown',
      ...Object.entries(stats.reasons).map(([k, v]) => `- ${k}: ${v}`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prisma-2020-summary.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* PRISMA 2020 Flow Diagram Card */}
      <div className="panel" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              PRISMA 2020 Systematic Review Screening
            </h2>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Classify candidate publications as Included, Maybe, or Excluded with structured exclusion reasons.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadPrismaSummary} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <IconDownload size={13} />
              <span>Export PRISMA Flow (.md)</span>
            </button>
            {markdownUrl && (
              <a href={markdownUrl} download="workspace-bibliography.md" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <IconDownload size={13} />
                <span>Bibliography (.md)</span>
              </a>
            )}
          </div>
        </div>

        {/* Visual PRISMA Flow Boxes */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))',
          gap: '12px',
          alignItems: 'stretch'
        }}>
          <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>1. Identified</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>{stats.identified}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Records in workspace corpus</div>
          </div>

          <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>2. Screened</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>{stats.screened}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{stats.unscreened} unscreened remaining</div>
          </div>

          <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--success-border)', backgroundColor: 'var(--success-light)' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--success)' }}>3. Included</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--success)', marginTop: '4px' }}>{stats.included}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Eligible for synthesis</div>
          </div>

          <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-light)' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>Needs Consensus</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent)', marginTop: '4px' }}>{stats.maybe}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Marked Maybe / borderline</div>
          </div>

          <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-light)' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--danger)' }}>Excluded</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--danger)', marginTop: '4px' }}>{stats.excluded}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              {Object.keys(stats.reasons).length > 0
                ? Object.entries(stats.reasons).map(([r, c]) => `${r} (${c})`).join(', ')
                : 'No exclusions recorded'}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Filter Queue:</span>
        {[
          { id: 'ALL', label: `All (${papers.length})` },
          { id: 'UNSCREENED', label: `Unscreened (${stats.unscreened})` },
          { id: 'INCLUDED', label: `Included (${stats.included})` },
          { id: 'MAYBE', label: `Maybe (${stats.maybe})` },
          { id: 'EXCLUDED', label: `Excluded (${stats.excluded})` }
        ].map(f => (
          <button
            key={f.id}
            type="button"
            className={filterStatus === f.id ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setFilterStatus(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Screening List */}
      {filteredPapers.length === 0 ? (
        <div className="panel" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No papers match the selected screening status.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredPapers.map(wp => {
            const p = wp.paper || {};
            const status = (wp.screeningStatus || 'UNSCREENED').toUpperCase();
            const activeReason = reasonDrafts[wp.paperId] ?? wp.exclusionReason ?? 'Out of Scope';
            return (
              <div key={wp.id} className="panel" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span className={`tag ${status === 'INCLUDED' ? 'tag-success' : status === 'EXCLUDED' ? 'tag-danger' : status === 'MAYBE' ? 'tag-accent' : ''}`} style={{ fontSize: '10.5px' }}>
                        {status}
                      </span>
                      {p.publicationYear && <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>{p.publicationYear}</span>}
                      {p.venue && <span style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>{p.venue}</span>}
                    </div>
                    <div
                      onClick={() => onSelectPaper && onSelectPaper(wp.paperId)}
                      className="table-link"
                      style={{ fontSize: '14.5px', fontWeight: 700, cursor: 'pointer', marginBottom: '4px' }}
                    >
                      {p.title || 'Untitled Paper'}
                    </div>
                    {p.abstractText && (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.45', maxHeight: '54px', overflow: 'hidden' }}>
                        {p.abstractText}
                      </div>
                    )}
                  </div>

                  {/* Screening Controls */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end', flexShrink: 0 }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${status === 'INCLUDED' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleSetDecision(wp.paperId, 'INCLUDED')}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <IconCheck size={12} /> Include
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${status === 'MAYBE' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleSetDecision(wp.paperId, 'MAYBE')}
                      >
                        Maybe
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${status === 'EXCLUDED' ? 'btn-primary' : 'btn-secondary'}`}
                        style={status === 'EXCLUDED' ? { backgroundColor: 'var(--danger)', borderColor: 'var(--danger)' } : undefined}
                        onClick={() => handleSetDecision(wp.paperId, 'EXCLUDED', activeReason)}
                      >
                        <IconClose size={12} /> Exclude
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <select
                        className="form-select"
                        style={{ fontSize: '11.5px', height: '30px', padding: '0 8px' }}
                        value={activeReason}
                        onChange={(e) => {
                          const newReason = e.target.value;
                          setReasonDrafts(prev => ({ ...prev, [wp.paperId]: newReason }));
                          if (status === 'EXCLUDED') {
                            handleSetDecision(wp.paperId, 'EXCLUDED', newReason);
                          }
                        }}
                      >
                        {EXCLUSION_REASONS.map(r => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      {p.doi && (
                        <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ padding: '4px 8px' }} title="Open DOI">
                          <IconExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
