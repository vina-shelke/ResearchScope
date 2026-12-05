import React, { useState } from 'react';
import { importBibliography } from '../../api/client';
import { IconClose, IconPlus } from '../Icons';
import { useToast } from '../Toast';

export default function BibImportModal({ isOpen, onClose, projects = [], onImported }) {
  const toast = useToast();
  const [content, setContent] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [importing, setImporting] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setContent(ev.target.result);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      toast.warning('Paste BibTeX or RIS content or upload a .bib/.ris file.');
      return;
    }
    setImporting(true);
    try {
      const res = await importBibliography(content.trim(), projectId);
      toast.success(`Imported ${res.importedCount || 0} ${res.format || ''} papers into ResearchScope.`);
      setContent('');
      if (onImported) onImported(res);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to import bibliography.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '640px', width: '92%' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>Import BibTeX / RIS References</h2>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Upload or paste `.bib` or `.ris` records (Zotero, Mendeley, EndNote, Google Scholar).
            </div>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            <IconClose size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main)' }}>
              Upload `.bib` / `.ris` file:
              <input
                type="file"
                accept=".bib,.ris,.txt"
                onChange={handleFileUpload}
                style={{ marginLeft: '8px', fontSize: '12px' }}
              />
            </label>
          </div>

          {projects.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                Assign Imported Papers to Project (optional)
              </label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">Corpus Only (No Project Link)</option>
                {projects.map(prj => (
                  <option key={prj.id} value={prj.id}>{prj.title}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
              BibTeX or RIS Content
            </label>
            <textarea
              className="form-textarea"
              rows={8}
              placeholder="@article{vaswani2017attention, title={Attention Is All You Need}, author={Vaswani, Ashish and Shazeer, Noam}, year={2017}, journal={NeurIPS}}"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={importing} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <IconPlus size={14} />
              <span>{importing ? 'Importing...' : 'Import & Deduplicate'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
