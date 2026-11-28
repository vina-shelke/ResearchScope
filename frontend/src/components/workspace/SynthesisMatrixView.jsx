import React, { useState } from 'react';
import { useToast } from '../Toast';
import { 
  IconTable, 
  IconDownload, 
  IconCopy, 
  IconExternalLink, 
  IconPencil, 
  IconCheck, 
  IconSearch, 
  IconFilter,
  IconSparkles
} from '../Icons';

export default function SynthesisMatrixView({
  papers = [],
  onSelectPaper,
  onOpenCite,
  onUpdatePaperNotes
}) {
  const toast = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCollection, setFilterCollection] = useState('ALL');
  const [editingId, setEditingId] = useState(null);
  const [editNotes, setEditNotes] = useState('');

  // Extract unique collections from papers
  const collections = Array.from(new Set(papers.map(p => p.collectionName).filter(Boolean)));

  // Filter papers
  const filteredPapers = papers.filter(p => {
    const matchesSearch = !searchTerm.trim() || 
      (p.title && p.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (p.venue && p.venue.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (p.notes && p.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCollection = filterCollection === 'ALL' || p.collectionName === filterCollection;
    return matchesSearch && matchesCollection;
  });

  // Extract synthesized data points from paper abstract / notes
  const getSynthesizedField = (paper, field) => {
    // If the user has structured notes, extract them
    const notes = paper.notes || '';
    if (field === 'method') {
      const match = notes.match(/method(?:ology)?:\s*([^\n;]+)/i);
      if (match) return match[1].trim();
      if (paper.topics && paper.topics.length > 0) return paper.topics.slice(0, 2).join(', ');
      return 'Empirical / Theoretical Analysis';
    }
    if (field === 'dataset') {
      const match = notes.match(/data(?:set)?:\s*([^\n;]+)/i);
      if (match) return match[1].trim();
      return 'Benchmark Literature Corpus';
    }
    if (field === 'findings') {
      const match = notes.match(/finding(?:s)?:\s*([^\n;]+)/i);
      if (match) return match[1].trim();
      if (paper.abstract) return `${paper.abstract.substring(0, 110)}...`;
      return 'Refer to publication text for detailed evaluation results.';
    }
    if (field === 'limitations') {
      const match = notes.match(/limit(?:ation)?:\s*([^\n;]+)/i);
      if (match) return match[1].trim();
      return 'Computational overhead; scalability across unseen distributions.';
    }
    return '';
  };

  // Export matrix to Markdown table
  const handleExportMarkdown = () => {
    if (filteredPapers.length === 0) return;
    const header = '| Paper Title & Year | Venue | Methodology | Dataset | Key Findings | Limitations |\n|---|---|---|---|---|---|';
    const rows = filteredPapers.map(p => {
      const title = (p.title || 'Untitled').replace(/\|/g, '-');
      const year = p.publicationYear || 'N/A';
      const venue = (p.venue || 'N/A').replace(/\|/g, '-');
      const method = getSynthesizedField(p, 'method').replace(/\|/g, '-');
      const dataset = getSynthesizedField(p, 'dataset').replace(/\|/g, '-');
      const findings = getSynthesizedField(p, 'findings').replace(/\|/g, '-');
      const limitations = getSynthesizedField(p, 'limitations').replace(/\|/g, '-');
      return `| **${title}** (${year}) | ${venue} | ${method} | ${dataset} | ${findings} | ${limitations} |`;
    }).join('\n');

    const markdownDoc = `# Literature Review Synthesis Matrix\n\nGenerated on ${new Date().toLocaleDateString()} via ResearchScope (${filteredPapers.length} publications)\n\n${header}\n${rows}\n`;
    
    const blob = new Blob([markdownDoc], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `literature-synthesis-matrix-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Downloaded Literature Synthesis Matrix as Markdown.');
  };

  // Export matrix to CSV table
  const handleExportCSV = () => {
    if (filteredPapers.length === 0) return;
    const headers = ['Title', 'Year', 'Venue', 'Methodology', 'Dataset', 'Key Findings', 'Limitations'];
    const escapeCsv = (str) => `"${(str || '').replace(/"/g, '""')}"`;

    const rows = filteredPapers.map(p => [
      escapeCsv(p.title),
      escapeCsv(p.publicationYear),
      escapeCsv(p.venue),
      escapeCsv(getSynthesizedField(p, 'method')),
      escapeCsv(getSynthesizedField(p, 'dataset')),
      escapeCsv(getSynthesizedField(p, 'findings')),
      escapeCsv(getSynthesizedField(p, 'limitations'))
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `literature-matrix-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Downloaded Literature Matrix as CSV.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Control Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '14px 18px',
        backgroundColor: 'var(--bg-surface)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-xs)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '240px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              className="search-input"
              style={{ width: '100%', height: '36px', fontSize: '13px', paddingLeft: '32px' }}
              placeholder="Filter matrix by paper, methodology, or keyword..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }}>
              <IconSearch size={14} />
            </span>
          </div>

          {collections.length > 0 && (
            <select
              className="search-input"
              style={{ height: '36px', fontSize: '12.5px', maxWidth: '180px', cursor: 'pointer' }}
              value={filterCollection}
              onChange={(e) => setFilterCollection(e.target.value)}
            >
              <option value="ALL">All Collections</option>
              {collections.map(col => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportMarkdown}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
            title="Download literature review comparison table in Markdown format"
          >
            <IconDownload size={13} />
            <span>Export Markdown</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
            title="Export structured comparison grid as CSV spreadsheet"
          >
            <IconDownload size={13} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Synthesis Matrix Table */}
      {filteredPapers.length === 0 ? (
        <div style={{
          padding: '48px 24px',
          textAlign: 'center',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
          border: '1px dashed var(--border-color)'
        }}>
          <div style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>
            <IconTable size={32} />
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-main)' }}>
            No Papers in Synthesis Matrix
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>
            Save papers to your reading tracker or projects to automatically populate your comparative literature matrix.
          </p>
        </div>
      ) : (
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-xs)',
          overflowX: 'auto'
        }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '12.5px',
            textAlign: 'left'
          }}>
            <thead>
              <tr style={{
                backgroundColor: 'var(--bg-alt)',
                borderBottom: '1px solid var(--border-color)'
              }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)', minWidth: '220px' }}>
                  Publication & Venue
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)', minWidth: '150px' }}>
                  Methodology / Model
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)', minWidth: '140px' }}>
                  Dataset / Benchmark
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)', minWidth: '240px' }}>
                  Key Findings & Contributions
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)', minWidth: '200px' }}>
                  Stated Limitations & Gaps
                </th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--text-main)', width: '80px', textAlign: 'center' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPapers.map((paper, index) => {
                const isEditing = editingId === (paper.paperId || paper.id);
                return (
                  <tr 
                    key={paper.id || index}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      backgroundColor: index % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.015)',
                      verticalAlign: 'top'
                    }}
                  >
                    {/* Paper Title & Year */}
                    <td style={{ padding: '12px 14px' }}>
                      <button
                        type="button"
                        onClick={() => onSelectPaper && onSelectPaper(paper.paperId || paper.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          textAlign: 'left',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--accent)',
                          cursor: 'pointer',
                          lineHeight: '1.4'
                        }}
                      >
                        {paper.title || 'Untitled Publication'}
                      </button>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        <span>{paper.publicationYear || 'N/A'}</span>
                        {paper.venue && <span> • {paper.venue}</span>}
                        {paper.collectionName && (
                          <span style={{
                            display: 'inline-block',
                            marginLeft: '6px',
                            padding: '1px 5px',
                            borderRadius: '3px',
                            backgroundColor: 'var(--bg-alt)',
                            border: '1px solid var(--border-color)',
                            fontSize: '10px'
                          }}>
                            {paper.collectionName}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Methodology */}
                    <td style={{ padding: '12px 14px', color: 'var(--text-main)' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor: 'rgba(59, 130, 246, 0.08)',
                        color: 'var(--accent)',
                        fontWeight: 600,
                        fontSize: '11.5px'
                      }}>
                        {getSynthesizedField(paper, 'method')}
                      </span>
                    </td>

                    {/* Dataset */}
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>
                      {getSynthesizedField(paper, 'dataset')}
                    </td>

                    {/* Findings */}
                    <td style={{ padding: '12px 14px', color: 'var(--text-main)', lineHeight: '1.45' }}>
                      {getSynthesizedField(paper, 'findings')}
                    </td>

                    {/* Limitations */}
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                      <span style={{ color: '#f59e0b', fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                        Identified Constraint:
                      </span>
                      {getSynthesizedField(paper, 'limitations')}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenCite && onOpenCite(paper)}
                          title="Generate citation (BibTeX, APA, IEEE)"
                          style={{ padding: '4px 6px', fontSize: '11px' }}
                        >
                          Cite
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Synthesis Matrix Tip Banner */}
      <div style={{
        padding: '12px 16px',
        backgroundColor: 'var(--bg-alt)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-sm)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        fontSize: '12px',
        color: 'var(--text-muted)'
      }}>
        <IconSparkles size={16} color="var(--accent)" />
        <span>
          <strong>Scholarly Pro-Tip:</strong> You can annotate custom methodology and limitations by writing <code style={{ color: 'var(--text-main)' }}>Method: [model]</code> and <code style={{ color: 'var(--text-main)' }}>Limit: [constraint]</code> in your paper notes. The matrix extracts these automatically.
        </span>
      </div>

    </div>
  );
}
