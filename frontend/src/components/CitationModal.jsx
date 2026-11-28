import React, { useState } from 'react';
import { getPaperBibTeXUrl, getPaperRisUrl } from '../api/client';
import { useToast } from './Toast';
import { IconCopy, IconDownload, IconCheck, IconClose } from './Icons';

// Formats authors for standard citation styles
export function formatAuthors(authors, style) {
  if (!authors || authors.length === 0) return 'Anonymous';
  const names = authors.map(a => (typeof a === 'string' ? a : a.name || 'Anonymous'));

  if (style === 'apa' || style === 'harvard') {
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]}, & ${names[1]}`;
    return `${names[0]}, et al.`;
  }
  if (style === 'mla') {
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]}, and ${names[1]}`;
    return `${names[0]}, et al.`;
  }
  if (style === 'ieee' || style === 'acm') {
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names[0]} et al.`;
  }
  if (style === 'vancouver') {
    return names.slice(0, 6).join(', ') + (names.length > 6 ? ', et al.' : '');
  }
  if (style === 'chicago') {
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]}, and ${names[1]}`;
    return `${names[0]} et al.`;
  }
  return names.join(' and ');
}

// Generate single paper citation by style
export function generateCitation(paper, style) {
  if (!paper) return '';
  const title = (paper.title || 'Untitled Publication').replace(/\.$/, '');
  const year = paper.publicationYear || 'n.d.';
  const venue = paper.venue || paper.publisher || 'Scholarly Repository';
  const doi = paper.doi ? (paper.doi.startsWith('http') ? paper.doi : `https://doi.org/${paper.doi}`) : null;
  const doiText = doi ? ` ${doi}` : '';

  switch (style) {
    case 'apa':
      return `${formatAuthors(paper.authors, 'apa')} (${year}). ${title}. ${venue}.${doiText}`;
    case 'mla':
      return `${formatAuthors(paper.authors, 'mla')} "${title}." ${venue}, ${year}.${doiText}`;
    case 'chicago':
      return `${formatAuthors(paper.authors, 'chicago')} ${year}. "${title}." ${venue}.${doiText}`;
    case 'ieee':
      return `[1] ${formatAuthors(paper.authors, 'ieee')}, "${title}," ${venue}, ${year}.${doi ? ` doi: ${paper.doi}.` : ''}`;
    case 'acm':
      return `${formatAuthors(paper.authors, 'acm')}. ${year}. ${title}. ${venue}.${doiText}`;
    case 'vancouver':
      return `${formatAuthors(paper.authors, 'vancouver')}. ${title}. ${venue}. ${year};${doiText}`;
    case 'harvard':
      return `${formatAuthors(paper.authors, 'harvard')}, ${year}. ${title}. ${venue}.${doiText}`;
    case 'ris':
      return generateRIS(paper);
    case 'bibtex': {
      const firstAuthor = paper.authors && paper.authors.length > 0
        ? (typeof paper.authors[0] === 'string' ? paper.authors[0] : paper.authors[0].name || 'Author')
        : 'Author';
      const cleanAuthorKey = firstAuthor.split(' ').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
      const key = `${cleanAuthorKey}${year}${title.slice(0, 10).toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      const authorList = (paper.authors || []).map(a => (typeof a === 'string' ? a : a.name)).join(' and ') || 'Anonymous';

      return `@article{${key},
  title = {${title}},
  author = {${authorList}},
  journal = {${venue}},
  year = {${year}}${paper.doi ? `,\n  doi = {${paper.doi}}` : ''}${paper.publisher ? `,\n  publisher = {${paper.publisher}}` : ''}
}`;
    }
    default:
      return '';
  }
}

// Generate standard RIS (Research Information Systems) format
export function generateRIS(paper) {
  if (!paper) return '';
  const title = paper.title || 'Untitled';
  const year = paper.publicationYear || '';
  const venue = paper.venue || paper.publisher || '';
  const doi = paper.doi || '';
  const lines = [
    'TY  - JOUR',
    `TI  - ${title}`
  ];
  if (paper.authors && Array.isArray(paper.authors)) {
    paper.authors.forEach(a => {
      const name = typeof a === 'string' ? a : (a.name || '');
      if (name) lines.push(`AU  - ${name}`);
    });
  }
  if (venue) lines.push(`JO  - ${venue}`);
  if (year) lines.push(`PY  - ${year}`);
  if (doi) lines.push(`DO  - ${doi}`);
  lines.push('ER  - ');
  return lines.join('\n');
}

// COinS (ContextObjects in Spans) generator for Zotero and Mendeley browser extensions
export function generateCOinS(paper) {
  if (!paper) return '';
  const params = new URLSearchParams();
  params.set('ctx_ver', 'Z39.88-2004');
  params.set('rft_val_fmt', 'info:ofi/fmt:kev:mtx:journal');
  params.set('rft.genre', 'article');
  params.set('rft.atitle', paper.title || '');
  if (paper.venue) params.set('rft.jtitle', paper.venue);
  if (paper.publicationYear) params.set('rft.date', String(paper.publicationYear));
  if (paper.doi) params.set('rft_id', `info:doi/${paper.doi}`);

  if (paper.authors && Array.isArray(paper.authors)) {
    paper.authors.forEach(a => {
      const name = typeof a === 'string' ? a : a.name;
      if (name) params.append('rft.au', name);
    });
  }

  return params.toString();
}

// Helper to trigger browser download
function downloadTextFile(content, filename, mimeType = 'text/plain') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function CitationModal({ paper, papers = null, onClose }) {
  const toast = useToast();
  const [activeFormat, setActiveFormat] = useState('apa');

  // Support both single paper and batch papers
  const paperList = papers && papers.length > 0 ? papers : (paper ? [paper] : []);
  const isBatch = paperList.length > 1;
  const targetPaper = paper || (paperList.length > 0 ? paperList[0] : null);

  if (paperList.length === 0) return null;

  // Generate citation text (single or batch)
  const citationText = isBatch
    ? paperList.map(p => generateCitation(p, activeFormat)).join('\n\n')
    : generateCitation(targetPaper, activeFormat);

  const coinsData = targetPaper ? generateCOinS(targetPaper) : '';

  const handleCopy = () => {
    if (!citationText) return;
    navigator.clipboard.writeText(citationText)
      .then(() => {
        toast.success(`Copied ${isBatch ? `${paperList.length} citations` : activeFormat.toUpperCase()} to clipboard.`);
      })
      .catch(() => {
        toast.error('Failed to copy to clipboard.');
      });
  };

  const handleDownloadBibTeX = () => {
    const bibContent = paperList.map(p => generateCitation(p, 'bibtex')).join('\n\n');
    const filename = isBatch ? `researchscope-citations-${paperList.length}.bib` : `citation-${targetPaper.id || 'paper'}.bib`;
    downloadTextFile(bibContent, filename, 'application/x-bibtex');
    toast.success(`Downloaded ${filename}`);
  };

  const handleDownloadRIS = () => {
    const risContent = paperList.map(p => generateRIS(p)).join('\n\n');
    const filename = isBatch ? `researchscope-citations-${paperList.length}.ris` : `citation-${targetPaper.id || 'paper'}.ris`;
    downloadTextFile(risContent, filename, 'application/x-research-info-systems');
    toast.success(`Downloaded ${filename}`);
  };

  const formats = [
    { key: 'apa', label: 'APA 7th' },
    { key: 'ieee', label: 'IEEE' },
    { key: 'acm', label: 'ACM' },
    { key: 'mla', label: 'MLA 9th' },
    { key: 'chicago', label: 'Chicago' },
    { key: 'harvard', label: 'Harvard' },
    { key: 'vancouver', label: 'Vancouver' },
    { key: 'bibtex', label: 'BibTeX (.bib)' },
    { key: 'ris', label: 'RIS (.ris)' }
  ];

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200 }}>
      <div 
        className="modal-card" 
        onClick={(e) => e.stopPropagation()} 
        style={{ maxWidth: '720px', padding: '0', overflow: 'hidden' }}
      >
        {/* Hidden COinS tag for automatic Zotero & Mendeley detection */}
        {coinsData && <span className="Z3988" title={coinsData} style={{ display: 'none' }} />}

        {/* Modal Header */}
        <div className="modal-header" style={{ padding: '18px 24px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span className="tag tag-accent">
                {isBatch ? `Batch Citation (${paperList.length} Publications)` : 'Academic Citation'}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                LaTeX, Zotero & Mendeley Compatible
              </span>
            </div>
            <h2 className="modal-title" style={{ fontSize: '18px', lineHeight: 1.35 }}>
              {isBatch 
                ? `Export Bibliography for ${paperList.length} Selected Papers` 
                : 'Cite This Publication'}
            </h2>
          </div>
          <button className="modal-close" onClick={onClose} title="Close dialog">
            <IconClose size={14} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px 24px' }}>
          {/* Format Tabs */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
            {formats.map(fmt => (
              <button
                key={fmt.key}
                type="button"
                className={`btn btn-sm ${activeFormat === fmt.key ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveFormat(fmt.key)}
                style={{ fontSize: '12px', fontWeight: activeFormat === fmt.key ? 700 : 500 }}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {/* Citation Preview Box */}
          <div style={{ position: 'relative', marginBottom: '18px' }}>
            <pre
              style={{
                backgroundColor: 'var(--bg-recessed)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '16px',
                fontFamily: ['bibtex', 'ris'].includes(activeFormat) ? 'var(--font-mono, monospace)' : 'inherit',
                fontSize: ['bibtex', 'ris'].includes(activeFormat) ? '12px' : '13px',
                lineHeight: '1.6',
                color: 'var(--text-main)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: '260px',
                overflowY: 'auto',
                margin: 0
              }}
            >
              {citationText}
            </pre>
          </div>

          {/* Metadata Strip for single paper */}
          {!isBatch && targetPaper && (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '14px', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginBottom: '16px' }}>
              <span>Year: <strong>{targetPaper.publicationYear || 'N/A'}</strong></span>
              <span>Venue: <strong>{targetPaper.venue || 'N/A'}</strong></span>
              {targetPaper.doi && <span>DOI: <code>{targetPaper.doi}</code></span>}
            </div>
          )}

          {/* Actions Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadBibTeX}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                title="Download .BIB file for LaTeX and Overleaf"
              >
                <IconDownload size={13} />
                <span>Download .BIB</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadRIS}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                title="Download .RIS file for Zotero, Mendeley, and EndNote"
              >
                <IconDownload size={13} />
                <span>Download .RIS</span>
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCopy}
                style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <IconCopy size={13} />
                <span>Copy to Clipboard</span>
              </button>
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
      </div>
    </div>
  );
}
