import React, { useState, useEffect } from 'react';
import { 
  fetchPapers, 
  fetchSemanticSearch,
  savePaper, 
  removeSavedPaper,
  createSavedSearch,
  getPapersCsvExportUrl, 
  getPapersBibTeXExportUrl,
  getPapersRisExportUrl 
} from '../api/client';
import { IconBookmark, IconSparkles, IconDownload, IconFileText, IconCheck, IconClose } from './Icons';
import { SkeletonTableRow } from './SkeletonLoader';
import { generateCOinS } from './CitationModal';
import PdfReaderModal from './PdfReaderModal';

const decodeHtml = (str) => {
  if (!str) return '';
  return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
};

export default function PapersView({ onSelectPaper, onAddToCompare, comparisonIds = [], onOpenCite }) {
  const [searchMode, setSearchMode] = useState('standard'); // 'standard' or 'semantic'
  const [papersData, setPapersData] = useState(null);
  const [semanticResults, setSemanticResults] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Standard search filters
  const [query, setQuery] = useState('');
  const [author, setAuthor] = useState('');
  const [institution, setInstitution] = useState('');
  const [year, setYear] = useState('');
  const [source, setSource] = useState('');
  const [minCitations, setMinCitations] = useState('');
  const [isOpenAccess, setIsOpenAccess] = useState('');
  const [paperType, setPaperType] = useState('');
  const [sortBy, setSortBy] = useState('publicationYear');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);
  const [savedMap, setSavedMap] = useState({});

  // Semantic query
  const [semanticQuery, setSemanticQuery] = useState('');
  const [saveSearchStatus, setSaveSearchStatus] = useState('');
  const [activePdfPaper, setActivePdfPaper] = useState(null);

  const filterParams = {
    q: query,
    author,
    institution,
    year: year ? parseInt(year) : null,
    source,
    minCitations: minCitations ? parseInt(minCitations) : null,
    isOpenAccess: isOpenAccess === '' ? null : (isOpenAccess === 'true'),
    paperType: paperType || null,
    sortBy,
    sortDir,
    page,
    size: 10
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (searchMode === 'semantic') {
        if (!semanticQuery.trim()) {
          setSemanticResults([]);
          setLoading(false);
          return;
        }
        const res = await fetchSemanticSearch(semanticQuery.trim(), 20);
        setSemanticResults(res || []);
      } else {
        const res = await fetchPapers(filterParams);
        setPapersData(res);
        const map = {};
        if (res && res.content) {
          res.content.forEach(p => {
            if (p.isSaved) map[p.id] = true;
          });
        }
        setSavedMap(prev => ({ ...prev, ...map }));
      }
    } catch (err) {
      console.error('Failed to load papers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, sortBy, sortDir, searchMode]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    loadData();
  };

  const handleToggleBookmark = async (paper) => {
    const isCurrentlySaved = Boolean(savedMap[paper.id]);
    try {
      if (isCurrentlySaved) {
        await removeSavedPaper(paper.id);
        setSavedMap(prev => ({ ...prev, [paper.id]: false }));
      } else {
        await savePaper(paper.id, { collectionName: 'Favorites' });
        setSavedMap(prev => ({ ...prev, [paper.id]: true }));
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  const handleSaveCurrentSearch = async () => {
    try {
      setSaveSearchStatus('Saving search...');
      const searchTitle = searchMode === 'semantic' 
        ? `Semantic: ${semanticQuery.slice(0, 30)}` 
        : (query ? `Query: ${query}` : `Filter (${new Date().toLocaleDateString()})`);

      await createSavedSearch({
        queryTitle: searchTitle,
        searchQuery: searchMode === 'semantic' ? semanticQuery : query,
        filtersJson: JSON.stringify(filterParams),
        searchType: searchMode === 'semantic' ? 'SEMANTIC' : 'KEYWORD'
      });
      setSaveSearchStatus('Saved to Workspace!');
      setTimeout(() => setSaveSearchStatus(''), 2500);
    } catch (err) {
      console.error('Failed to save search:', err);
      setSaveSearchStatus('Error saving');
      setTimeout(() => setSaveSearchStatus(''), 2500);
    }
  };

  const isPaperInCompare = (id) => comparisonIds.includes(String(id));

  return (
    <div>
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="section-title">Scholarly Papers Explorer</h1>
          <div className="section-description">
            Search, filter, compare, and analyze academic literature using traditional metadata facets or natural language semantic matching
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={handleSaveCurrentSearch}
            title="Save current search criteria to Workspace"
          >
            <IconBookmark size={13} /> Save Search Query
          </button>
          {saveSearchStatus && (
            <span style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 600 }}>{saveSearchStatus}</span>
          )}

          <a 
            href={getPapersCsvExportUrl(filterParams)}
            download="research-papers.csv"
            className="btn btn-secondary btn-sm"
            style={{ textDecoration: 'none' }}
          >
            <IconDownload size={13} /> Export CSV
          </a>
          <a 
            href={getPapersBibTeXExportUrl(filterParams)}
            download="research-papers.bib"
            className="btn btn-secondary btn-sm"
            style={{ textDecoration: 'none' }}
          >
            <IconDownload size={13} /> Export BibTeX
          </a>
          <a 
            href={getPapersRisExportUrl(filterParams)}
            download="research-papers.ris"
            className="btn btn-secondary btn-sm"
            style={{ textDecoration: 'none' }}
          >
            <IconDownload size={13} /> Export RIS
          </a>
        </div>
      </div>

      {/* Search Mode Toggle Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
        <button
          className={`btn btn-sm ${searchMode === 'standard' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setSearchMode('standard'); setPage(0); }}
        >
          Structured Keyword & Facet Search
        </button>
        <button
          className={`btn btn-sm ${searchMode === 'semantic' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setSearchMode('semantic'); }}
        >
          <IconSparkles size={13} /> Semantic & Natural Language Search
        </button>
      </div>

      {/* Advanced Quick Filter Chips Bar */}
      {searchMode === 'standard' && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '14px',
          padding: '10px 14px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-color)',
          fontSize: '12px'
        }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Quick Filters:
          </span>

          {/* Year Range Quick Pills */}
          {[
            { label: 'All Years', val: '' },
            { label: '2024+ (Recent)', val: '2024' },
            { label: 'Last 3 Yrs (2023+)', val: '2023' },
            { label: 'Last 5 Yrs (2021+)', val: '2021' }
          ].map(p => (
            <button
              key={p.label}
              type="button"
              className={`btn btn-sm ${year === p.val ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '11px', padding: '3px 8px' }}
              onClick={() => { setYear(p.val); setPage(0); }}
            >
              {p.label}
            </button>
          ))}

          <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--border-color)', margin: '0 4px' }} />

          {/* Open Access Toggle */}
          <button
            type="button"
            className={`btn btn-sm ${isOpenAccess === 'true' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '11px', padding: '3px 8px' }}
            onClick={() => { setIsOpenAccess(prev => prev === 'true' ? '' : 'true'); setPage(0); }}
          >
            {isOpenAccess === 'true' ? '✓ Open Access Only' : 'Open Access Only'}
          </button>

          <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--border-color)', margin: '0 4px' }} />

          {/* Field of Study Quick Chips */}
          {['Generative AI', 'Computer Vision', 'LLMs', 'Quantum', 'Healthcare AI'].map(field => (
            <button
              key={field}
              type="button"
              className="btn btn-secondary btn-sm"
              style={{
                fontSize: '11px',
                padding: '3px 8px',
                borderColor: query === field ? 'var(--accent)' : 'var(--border-color)',
                color: query === field ? 'var(--accent)' : 'var(--text-muted)'
              }}
              onClick={() => { setQuery(field); setPage(0); }}
            >
              {field}
            </button>
          ))}

          {(year || isOpenAccess || query || author || institution) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px', padding: '3px 8px', color: 'var(--danger)', marginLeft: 'auto' }}
              onClick={() => {
                setQuery('');
                setAuthor('');
                setInstitution('');
                setYear('');
                setIsOpenAccess('');
                setMinCitations('');
                setPage(0);
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Filter / Search Panel */}
      <div className="panel" style={{ marginBottom: '20px', padding: '20px 24px' }}>
        {searchMode === 'semantic' ? (
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 280px', minWidth: 0 }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>
                Natural Language Research Query or Problem Statement
              </label>
              <input
                type="text"
                className="search-input"
                style={{ width: '100%', padding: '10px 14px', fontSize: '13.5px' }}
                placeholder="e.g., Explainable zero-shot transfer learning with vision-language models for biomedical imaging"
                value={semanticQuery}
                onChange={(e) => setSemanticQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ height: '42px', marginTop: '18px' }}>
              Semantic Search
            </button>
          </form>
        ) : (
          <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Keyword / Title</label>
              <input 
                type="text" 
                className="search-input" 
                style={{ width: '100%' }}
                placeholder="e.g. Generative AI"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Author Name</label>
              <input 
                type="text" 
                className="search-input" 
                style={{ width: '100%' }}
                placeholder="e.g. Smith"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Institution</label>
              <input 
                type="text" 
                className="search-input" 
                style={{ width: '100%' }}
                placeholder="e.g. Stanford"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Publication Year</label>
              <input 
                type="number" 
                className="search-input" 
                style={{ width: '100%' }}
                placeholder="e.g. 2024"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Open Access</label>
              <select 
                className="search-input" 
                style={{ width: '100%' }}
                value={isOpenAccess}
                onChange={(e) => setIsOpenAccess(e.target.value)}
              >
                <option value="">All Access Types</option>
                <option value="true">Open Access Only</option>
                <option value="false">Subscription / Closed</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Paper Type</label>
              <select 
                className="search-input" 
                style={{ width: '100%' }}
                value={paperType}
                onChange={(e) => setPaperType(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="article">Article / Journal</option>
                <option value="book-chapter">Book Chapter</option>
                <option value="proceedings-article">Conference / Proceeding</option>
                <option value="preprint">Preprint</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Source Provider</label>
              <select 
                className="search-input" 
                style={{ width: '100%' }}
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                <option value="">All Sources</option>
                <option value="OpenAlex">OpenAlex</option>
                <option value="Crossref">Crossref</option>
                <option value="Semantic Scholar">Semantic Scholar</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Min Citations</label>
              <input 
                type="number" 
                className="search-input" 
                style={{ width: '100%' }}
                placeholder="e.g. 5"
                value={minCitations}
                onChange={(e) => setMinCitations(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Sort By</label>
              <select 
                className="search-input" 
                style={{ width: '100%' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="publicationYear">Publication Year</option>
                <option value="citationCount">Citation Count</option>
                <option value="title">Title</option>
              </select>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Apply Filters</button>
            </div>
          </form>
        )}
      </div>

      {loading ? (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '36px' }}>Save</th>
                <th>{searchMode === 'semantic' ? 'Relevance Score' : 'Paper Title & Authors'}</th>
                <th>{searchMode === 'semantic' ? 'Paper Title & Authors' : 'Year'}</th>
                <th>{searchMode === 'semantic' ? 'Year' : 'Venue / Journal'}</th>
                <th>{searchMode === 'semantic' ? 'Venue' : 'Citations'}</th>
                <th>{searchMode === 'semantic' ? 'Citations' : 'Access'}</th>
                <th>{searchMode === 'semantic' ? 'Access' : 'Topics'}</th>
                <th>{searchMode === 'semantic' ? 'Actions' : 'Source'}</th>
                {searchMode !== 'semantic' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              <SkeletonTableRow columns={searchMode === 'semantic' ? 8 : 9} />
              <SkeletonTableRow columns={searchMode === 'semantic' ? 8 : 9} />
              <SkeletonTableRow columns={searchMode === 'semantic' ? 8 : 9} />
              <SkeletonTableRow columns={searchMode === 'semantic' ? 8 : 9} />
              <SkeletonTableRow columns={searchMode === 'semantic' ? 8 : 9} />
            </tbody>
          </table>
        </div>
      ) : searchMode === 'semantic' ? (
        /* Semantic Results Table */
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            Found {semanticResults ? semanticResults.length : 0} conceptually relevant papers ranked by hybrid semantic score
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '36px' }}>Save</th>
                  <th>Relevance Score</th>
                  <th>Paper Title & Authors</th>
                  <th>Year</th>
                  <th>Venue</th>
                  <th>Citations</th>
                  <th>Access</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {semanticResults && semanticResults.length > 0 ? (
                  semanticResults.map((p) => {
                    const saved = Boolean(savedMap[p.id]);
                    const inCompare = isPaperInCompare(p.id);
                    return (
                      <tr key={p.id}>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(p)}
                            title={saved ? "Remove from Library" : "Save to Library"}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '4px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <IconBookmark size={16} filled={saved} color={saved ? 'var(--accent)' : 'var(--text-subtle)'} />
                          </button>
                        </td>
                        <td>
                          <span className="tag tag-accent" style={{ fontWeight: 700 }}>
                            {p.score ? `${Math.round(p.score * 100)}% match` : 'Matched'}
                          </span>
                        </td>
                        <td style={{ minWidth: '240px', maxWidth: '420px', wordBreak: 'break-word' }}>
                          <span className="Z3988" title={generateCOinS(p)} style={{ display: 'none' }} />
                          <div className="table-link" onClick={() => onSelectPaper(p.id)} style={{ fontSize: '14px', marginBottom: '4px', lineHeight: '1.35', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                            {p.title}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                            {p.authors && p.authors.length > 0 ? p.authors.map(a => a.name).join(', ') : 'Authors n/a'}
                          </div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{p.publicationYear || 'N/A'}</td>
                        <td style={{ fontSize: '12px' }}>{decodeHtml(p.venue) || 'N/A'}</td>
                        <td style={{ minWidth: '90px' }}>
                          <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{p.citationCount || 0}</div>
                          {p.citationCount > 0 && (
                            <div 
                              style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', marginTop: '2px' }}
                              title="Citation velocity: Average citations per year"
                            >
                              {Math.round((p.citationCount || 0) / Math.max(1, new Date().getFullYear() - (p.publicationYear || new Date().getFullYear())))}/yr
                            </div>
                          )}
                        </td>
                        <td>
                          {p.isOpenAccess ? (
                            <span className="tag tag-success">OA</span>
                          ) : (
                            <span className="tag" style={{ opacity: 0.6 }}>Sub</span>
                          )}
                        </td>
                        <td style={{ minWidth: '125px', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                            <button className="btn btn-secondary btn-sm" style={{ padding: '3px 6px', fontSize: '11px', textAlign: 'center' }} onClick={() => onSelectPaper(p.id)}>
                              Inspect
                            </button>
                            {onOpenCite && (
                              <button 
                                className="btn btn-secondary btn-sm" 
                                style={{ padding: '3px 6px', fontSize: '11px', textAlign: 'center' }}
                                onClick={() => onOpenCite(p)}
                                title="Format citation (APA, MLA, Chicago, IEEE, Harvard, BibTeX)"
                              >
                                Cite
                              </button>
                            )}
                            {(p.isOpenAccess || p.pdfUrl) && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setActivePdfPaper(p)}
                                title="Open in Open-Access PDF Reader & Annotation Drawer"
                                style={{ padding: '3px 6px', fontSize: '11px', textAlign: 'center', color: '#10b981' }}
                              >
                                PDF
                              </button>
                            )}
                            {onAddToCompare && (
                              <button
                                className={`btn btn-sm ${inCompare ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ padding: '3px 6px', fontSize: '11px', textAlign: 'center', gridColumn: (p.isOpenAccess || p.pdfUrl) ? 'auto' : 'span 2' }}
                                onClick={() => onAddToCompare(p.id)}
                              >
                                {inCompare ? 'Added' : '+ Compare'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                      No papers matched the semantic query. Try expanding your search terms.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Standard Results Table */
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '36px' }}>Save</th>
                <th style={{ minWidth: '150px' }}>Paper Title & Authors</th>
                <th style={{ width: '50px' }}>Year</th>
                <th style={{ width: '95px' }}>Venue / Journal</th>
                <th style={{ width: '60px' }}>Citations</th>
                <th style={{ width: '45px' }}>Access</th>
                <th style={{ width: '85px' }}>Topics</th>
                <th style={{ width: '75px' }}>Source</th>
                <th style={{ width: '125px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {papersData && papersData.content && papersData.content.length > 0 ? (
                papersData.content.map((p) => {
                  const saved = Boolean(savedMap[p.id]);
                  const inCompare = isPaperInCompare(p.id);
                  return (
                    <tr key={p.id}>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(p)}
                          title={saved ? "Remove from Library" : "Save to Library"}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'color 0.15s ease'
                          }}
                        >
                          <IconBookmark size={16} filled={saved} color={saved ? 'var(--accent)' : 'var(--text-subtle)'} />
                        </button>
                      </td>
                      <td style={{ minWidth: '150px', maxWidth: '240px', wordBreak: 'break-word' }}>
                        <span className="Z3988" title={generateCOinS(p)} style={{ display: 'none' }} />
                        <div className="table-link" onClick={() => onSelectPaper(p.id)} style={{ fontSize: '13.5px', marginBottom: '3px', lineHeight: '1.35', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                          {decodeHtml(p.title)}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                          {p.authors && p.authors.length > 0 ? p.authors.map(a => a.name).join(', ') : 'Authors n/a'}
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600, width: '50px' }}>{p.publicationYear || 'N/A'}</td>
                      <td style={{ fontSize: '12px', maxWidth: '95px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={p.venue}>{decodeHtml(p.venue) || 'N/A'}</td>
                      <td style={{ width: '60px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{p.citationCount || 0}</div>
                        {p.citationCount > 0 && (
                          <div 
                            style={{ fontSize: '10px', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', marginTop: '1px' }}
                            title="Citation velocity: Average citations per year"
                          >
                            {Math.round((p.citationCount || 0) / Math.max(1, new Date().getFullYear() - (p.publicationYear || new Date().getFullYear())))}/yr
                          </div>
                        )}
                      </td>
                      <td style={{ width: '45px', whiteSpace: 'nowrap' }}>
                        {p.isOpenAccess ? (
                          <span className="tag tag-success" style={{ fontSize: '10px', padding: '1px 4px' }}>
                            OA
                          </span>
                        ) : (
                          <span className="tag" style={{ opacity: 0.6, fontSize: '10px', padding: '1px 4px' }}>Sub</span>
                        )}
                      </td>
                      <td style={{ maxWidth: '85px' }}>
                        {p.topics && p.topics[0] && (
                          <span className="tag" style={{ display: 'inline-block', maxWidth: '75px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '10px', padding: '1px 4px', verticalAlign: 'middle' }} title={p.topics.map(t => t.name).join(', ')}>
                            {p.topics[0].name}
                          </span>
                        )}
                      </td>
                      <td style={{ maxWidth: '75px' }}>
                        <span className="tag tag-accent" style={{ display: 'inline-block', maxWidth: '65px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '10px', padding: '1px 4px', verticalAlign: 'middle' }} title={p.source}>
                          {p.source ? (p.source.length > 9 ? p.source.split(',')[0] + '+' : p.source) : 'Scholar'}
                        </span>
                      </td>
                      <td style={{ width: '125px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px' }}>
                          <button className="btn btn-secondary btn-sm" style={{ padding: '2px 4px', fontSize: '10.5px', textAlign: 'center' }} onClick={() => onSelectPaper(p.id)}>
                            Inspect
                          </button>
                          {onOpenCite && (
                            <button 
                              className="btn btn-secondary btn-sm" 
                              style={{ padding: '2px 4px', fontSize: '10.5px', textAlign: 'center' }}
                              onClick={() => onOpenCite(p)}
                              title="Format citation (APA, MLA, Chicago, IEEE, Harvard, BibTeX)"
                            >
                              Cite
                            </button>
                          )}
                          {(p.isOpenAccess || p.pdfUrl) && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setActivePdfPaper(p)}
                              title="Open in Open-Access PDF Reader & Annotation Drawer"
                              style={{ padding: '2px 4px', fontSize: '10.5px', textAlign: 'center', color: '#10b981' }}
                            >
                              PDF
                            </button>
                          )}
                          {onAddToCompare && (
                            <button 
                              className={`btn btn-sm ${inCompare ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ padding: '2px 4px', fontSize: '10.5px', textAlign: 'center', gridColumn: (p.isOpenAccess || p.pdfUrl) ? 'auto' : 'span 2' }}
                              onClick={() => onAddToCompare(p.id)}
                            >
                              {inCompare ? 'Added' : '+ Compare'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    No research papers matched your search parameters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {papersData && (
            <div className="pagination">
              <div>Page {papersData.pageNumber + 1} of {papersData.totalPages || 1} ({papersData.totalElements} records)</div>
              <div className="pagination-controls">
                <button 
                  className="btn btn-secondary btn-sm" 
                  disabled={papersData.pageNumber === 0} 
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button 
                  className="btn btn-secondary btn-sm" 
                  disabled={papersData.isLast} 
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Embedded Open-Access PDF Reader & Annotation Drawer Modal */}
      {activePdfPaper && (
        <PdfReaderModal
          paper={activePdfPaper}
          onClose={() => setActivePdfPaper(null)}
          onOpenCite={onOpenCite}
        />
      )}
    </div>
  );
}
