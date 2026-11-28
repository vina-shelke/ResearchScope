import React, { useState } from 'react';
import { useToast } from './Toast';
import { 
  IconClose, 
  IconDownload, 
  IconExternalLink, 
  IconSparkles, 
  IconPencil, 
  IconCheck, 
  IconPaper,
  IconShieldCheck
} from './Icons';
import { updatePaperReadingStatus } from '../api/client';

export default function PdfReaderModal({
  paper,
  onClose,
  onOpenAiAssistant,
  onOpenCite
}) {
  const toast = useToast();
  const [activeNoteTab, setActiveNoteTab] = useState('notes'); // 'notes' or 'metadata'
  const [notes, setNotes] = useState(paper?.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [iframeError, setIframeError] = useState(false);

  if (!paper) return null;

  // Resolve best PDF URL or Fallback
  const pdfUrl = paper.pdfUrl || (paper.doi ? `https://doi.org/${paper.doi}` : null);
  const isOpenAccess = paper.isOpenAccess || Boolean(paper.pdfUrl);

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await updatePaperReadingStatus(paper.id || paper.paperId, { notes });
      toast.success('Annotated notes saved to your Research Workspace.');
    } catch (err) {
      console.error('Failed to save notes:', err);
      toast.error('Failed to save notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleInsertSectionPrompt = (sectionName) => {
    const template = `\n[${sectionName}]: `;
    setNotes(prev => (prev ? `${prev}${template}` : `[${sectionName}]: `));
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200, padding: '16px' }}>
      <div 
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '1240px',
          width: '98%',
          height: '92vh',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-modal)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0
        }}
      >
        {/* Header Bar */}
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              color: '#10b981',
              flexShrink: 0
            }}>
              <IconShieldCheck size={16} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="tag tag-accent" style={{ fontSize: '10.5px', padding: '1px 6px' }}>
                  {isOpenAccess ? 'Open Access Publication' : 'Scholarly Publication'}
                </span>
                {paper.publicationYear && (
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {paper.publicationYear}
                  </span>
                )}
              </div>
              <h2 style={{
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--text-main)',
                margin: '2px 0 0 0',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {paper.title || 'Untitled Publication'}
              </h2>
            </div>
          </div>

          {/* Action Header Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {pdfUrl && (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
                style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                title="Open original PDF in external browser tab"
              >
                <IconExternalLink size={13} />
                <span>Open in Tab</span>
              </a>
            )}
            {onOpenCite && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenCite(paper)}
                style={{ fontSize: '12px' }}
              >
                Cite
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary btn-sm"
              style={{ width: '30px', height: '30px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <IconClose size={14} />
            </button>
          </div>
        </div>

        {/* Split Screen Workspace Body */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          
          {/* Left Panel: Embedded PDF Reader or Interactive View */}
          <div style={{
            flex: 1,
            minWidth: 0,
            borderRight: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--bg-recessed)'
          }}>
            {pdfUrl && !iframeError ? (
              <iframe
                src={pdfUrl}
                title={paper.title}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  backgroundColor: '#ffffff'
                }}
                onError={() => setIframeError(true)}
              />
            ) : (
              /* Fallback Reader if iframe blocked by CORS or PDF absent */
              <div style={{
                padding: '36px',
                overflowY: 'auto',
                flex: 1,
                maxWidth: '800px',
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '24px'
              }}>
                <div style={{
                  padding: '24px',
                  backgroundColor: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-xs)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <span className="tag tag-accent">Direct Open-Access Link</span>
                    {paper.venue && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{paper.venue}</span>}
                  </div>
                  <h1 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main)', lineHeight: '1.35', marginBottom: '12px' }}>
                    {paper.title}
                  </h1>
                  <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                    {paper.abstract || 'No abstract text available in current repository index.'}
                  </p>
                  
                  {pdfUrl && (
                    <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary"
                        style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                      >
                        <IconDownload size={14} />
                        <span>Download Full-Text PDF</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Notes, Annotations & AI Synthesis Drawer */}
          <div style={{
            width: '380px',
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--bg-surface)'
          }}>
            {/* Drawer Sub-tabs */}
            <div style={{
              display: 'flex',
              borderBottom: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-alt)'
            }}>
              <button
                type="button"
                onClick={() => setActiveNoteTab('notes')}
                style={{
                  flex: 1,
                  padding: '10px',
                  fontSize: '12px',
                  fontWeight: activeNoteTab === 'notes' ? 700 : 500,
                  color: activeNoteTab === 'notes' ? 'var(--text-main)' : 'var(--text-muted)',
                  borderBottom: activeNoteTab === 'notes' ? '2px solid var(--accent)' : 'none',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  background: 'none',
                  cursor: 'pointer'
                }}
              >
                Research Annotations
              </button>
              <button
                type="button"
                onClick={() => setActiveNoteTab('metadata')}
                style={{
                  flex: 1,
                  padding: '10px',
                  fontSize: '12px',
                  fontWeight: activeNoteTab === 'metadata' ? 700 : 500,
                  color: activeNoteTab === 'metadata' ? 'var(--text-main)' : 'var(--text-muted)',
                  borderBottom: activeNoteTab === 'metadata' ? '2px solid var(--accent)' : 'none',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  background: 'none',
                  cursor: 'pointer'
                }}
              >
                Paper Metadata
              </button>
            </div>

            {/* Drawer Content */}
            <div style={{ padding: '16px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {activeNoteTab === 'notes' ? (
                <>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Quick Structural Prompts
                      </label>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {['Method', 'Dataset', 'Findings', 'Limitations'].map(section => (
                        <button
                          key={section}
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '11px', padding: '3px 8px' }}
                          onClick={() => handleInsertSectionPrompt(section)}
                        >
                          + {section}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                      Marginal Notes & Key Takeaways
                    </label>
                    <textarea
                      className="search-input"
                      style={{
                        width: '100%',
                        flex: 1,
                        minHeight: '220px',
                        fontSize: '13px',
                        lineHeight: '1.5',
                        resize: 'none',
                        padding: '10px'
                      }}
                      placeholder="Type research observations, methodology notes, or key equations from this paper..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    style={{ fontWeight: 700, height: '36px' }}
                  >
                    {savingNotes ? 'Saving to Workspace...' : 'Save Annotations to Workspace'}
                  </button>

                  {/* Ask AI Trigger */}
                  {onOpenAiAssistant && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenAiAssistant(paper)}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', height: '36px' }}
                    >
                      <IconSparkles size={14} color="var(--accent)" />
                      <span>Ask AI Assistant About This Paper</span>
                    </button>
                  )}
                </>
              ) : (
                /* Metadata View */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12.5px' }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>Authors</div>
                    <div style={{ color: 'var(--text-main)', marginTop: '2px', fontWeight: 600 }}>
                      {(paper.authors || []).map(a => (typeof a === 'string' ? a : a.name)).join(', ') || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>Venue / Journal</div>
                    <div style={{ color: 'var(--text-main)', marginTop: '2px' }}>{paper.venue || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>Citations</div>
                    <div style={{ color: 'var(--text-main)', marginTop: '2px', fontWeight: 700 }}>{paper.citationCount || 0} citations</div>
                  </div>
                  {paper.doi && (
                    <div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>DOI</div>
                      <div style={{ color: 'var(--accent)', marginTop: '2px', wordBreak: 'break-all' }}>{paper.doi}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
