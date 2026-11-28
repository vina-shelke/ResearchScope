import React, { useState, useEffect, useRef } from 'react';
import { fetchPapers, getWorkspaceBibTeXUrl, getWorkspaceCsvUrl } from '../api/client';
import { 
  IconSearch, 
  IconSparkles, 
  IconPaper, 
  IconTrend, 
  IconGaps, 
  IconGraph, 
  IconCompare, 
  IconWorkspace, 
  IconPlus, 
  IconBookOpen, 
  IconDownload, 
  IconAlert, 
  IconSun, 
  IconMoon,
  IconCheck,
  IconKeyboard,
  IconTable
} from './Icons';

export default function CommandPalette({
  isOpen,
  onClose,
  onNavigateTab,
  onSelectPaper,
  onToggleTheme,
  currentTheme,
  onSearch,
  onOpenAlerts,
  onOpenAuthModal,
  onOpenShortcuts
}) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL'); // 'ALL', 'ACTIONS', 'NAV', 'PAPERS'
  const [paperResults, setPaperResults] = useState([]);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef(null);

  // All core navigation & action commands
  const allCommands = [
    // --- WORKSPACE & CREATION ACTIONS ---
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'new-project', 
      label: 'Create New Research Project', 
      meta: 'Launch structured project folder with literature matrix', 
      icon: IconPlus,
      badge: 'ACTION',
      action: () => {
        onNavigateTab('workspace');
        setTimeout(() => {
          const btn = document.querySelector('.workspace-quick-actions button');
          if (btn) btn.click();
        }, 100);
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'start-review', 
      label: 'Start Literature Review Synthesis', 
      meta: 'Synthesize bibliography, methodology & thematic outline', 
      icon: IconBookOpen,
      badge: 'WORKSPACE',
      action: () => {
        onNavigateTab('workspace');
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'open-alerts', 
      label: 'Manage Topic Alerts & Literature Feeds', 
      meta: 'Configure automated tracking for newly published papers', 
      icon: IconAlert,
      badge: 'FEEDS',
      action: () => {
        if (onOpenAlerts) onOpenAlerts();
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'export-bibtex', 
      label: 'Export Workspace Citations (BibTeX)', 
      meta: 'Download .bib formatted citations for LaTeX & Overleaf', 
      icon: IconDownload,
      badge: 'EXPORT',
      action: () => {
        window.open(getWorkspaceBibTeXUrl(), '_blank');
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'export-csv', 
      label: 'Export Workspace Library (CSV Matrix)', 
      meta: 'Download spreadsheet with metadata, notes & reading status', 
      icon: IconDownload,
      badge: 'EXPORT',
      action: () => {
        window.open(getWorkspaceCsvUrl(), '_blank');
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'theme-toggle', 
      label: `Switch to ${currentTheme === 'dark' ? 'Light' : 'Dark'} Theme`, 
      meta: 'Toggle crisp daylight and dark obsidian color modes', 
      icon: currentTheme === 'dark' ? IconSun : IconMoon,
      badge: 'THEME',
      action: onToggleTheme 
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'open-matrix', 
      label: 'Open Literature Synthesis Matrix', 
      meta: 'Side-by-side comparison of methodology, datasets & findings', 
      icon: IconTable,
      badge: 'MATRIX',
      action: () => {
        onNavigateTab('workspace');
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'open-shortcuts', 
      label: 'Show Keyboard Shortcuts Cheatsheet', 
      meta: 'Display quick hotkeys for navigation, discovery & AI', 
      icon: IconKeyboard,
      badge: 'HOTKEYS',
      action: () => {
        if (onOpenShortcuts) onOpenShortcuts();
      }
    },
    { 
      type: 'action', 
      category: 'ACTIONS', 
      id: 'auth-profile', 
      label: 'Scholarly Account & Academic Profile', 
      meta: 'View affiliation, profession role, and login status', 
      icon: IconWorkspace,
      badge: 'PROFILE',
      action: () => {
        if (onOpenAuthModal) onOpenAuthModal('profile');
      }
    },

    // --- NAVIGATION COMMANDS ---
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-dashboard', 
      label: 'Research Landscape & Domain Intelligence', 
      meta: 'Macro overview, citation trends & collaboration KPIs', 
      icon: IconTrend,
      badge: 'PAGE',
      tab: 'dashboard' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-papers', 
      label: 'Academic Papers Catalog Explorer', 
      meta: 'Deduplicated corpus across OpenAlex, Crossref & Semantic Scholar', 
      icon: IconPaper,
      badge: 'PAGE',
      tab: 'papers' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-ai', 
      label: 'AI Research Assistant (Grounded RAG)', 
      meta: 'Interactive paper Q&A, author limitations & multi-study synthesis', 
      icon: IconSparkles,
      badge: 'AI ASSISTANT',
      tab: 'ai' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-gaps', 
      label: 'Research Gap Intelligence', 
      meta: 'Discover candidate research voids and underexplored questions', 
      icon: IconGaps,
      badge: 'FRONTIER',
      tab: 'gaps' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-connections', 
      label: 'Scholarly Knowledge Graph Topology', 
      meta: 'Interactive citation networks, author collaborations & topics', 
      icon: IconGraph,
      badge: 'GRAPH',
      tab: 'connections' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-comparison', 
      label: 'Paper Comparison Lab & 11D Matrix', 
      meta: 'Side-by-side evaluation of methodologies, metrics & datasets', 
      icon: IconCompare,
      badge: 'COMPARISON',
      tab: 'comparison' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-workspace', 
      label: 'Research Workspace Command Center', 
      meta: 'Reading tracker, research projects, teams & literature reviews', 
      icon: IconWorkspace,
      badge: 'WORKSPACE',
      tab: 'workspace' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-authors', 
      label: 'Author Directory & Impact Metrics', 
      meta: 'Discover lead authors, citation counts & institutional output', 
      icon: IconPaper,
      badge: 'PAGE',
      tab: 'authors' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-institutions', 
      label: 'Research Institutions Directory', 
      meta: 'Academic universities and corporate research affiliations', 
      icon: IconWorkspace,
      badge: 'PAGE',
      tab: 'institutions' 
    },
    { 
      type: 'nav', 
      category: 'NAV', 
      id: 'nav-topics', 
      label: 'Research Topics Taxonomy', 
      meta: 'Ontological concepts, subfields & growth velocity', 
      icon: IconTrend,
      badge: 'PAGE',
      tab: 'topics' 
    }
  ];

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setCategoryFilter('ALL');
      setPaperResults([]);
      setSelectedIndex(0);
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 50);
    }
  }, [isOpen]);

  // Live search papers when user types query
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setPaperResults([]);
      setLoadingPapers(false);
      return;
    }

    setLoadingPapers(true);
    const timer = setTimeout(() => {
      fetchPapers({ q: query.trim(), size: 5 })
        .then(data => {
          setPaperResults((data.content || []).map(p => ({
            type: 'paper',
            category: 'PAPERS',
            id: `paper-${p.id}`,
            label: p.title,
            meta: `${p.publicationYear || 'n.d.'} • ${p.venue || 'Scholarly Publication'} • ${p.citationCount || 0} citations`,
            icon: IconPaper,
            badge: 'PAPER',
            paperId: p.id
          })));
        })
        .catch(() => setPaperResults([]))
        .finally(() => setLoadingPapers(false));
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  // Build Dynamic Query Actions if user typed something
  const dynamicQueryActions = query.trim() ? [
    {
      type: 'dynamic-search',
      category: 'ACTIONS',
      id: 'dyn-search-literature',
      label: `Search literature for "${query.trim()}"`,
      meta: 'Execute multi-provider search across OpenAlex, Crossref & Semantic Scholar',
      icon: IconSearch,
      badge: 'SEARCH',
      action: () => {
        if (onSearch) onSearch(query.trim());
      }
    },
    {
      type: 'dynamic-ai',
      category: 'ACTIONS',
      id: 'dyn-ask-ai',
      label: `Ask AI Assistant: "${query.trim()}"`,
      meta: 'Run grounded literature synthesis and identify research limitations',
      icon: IconSparkles,
      badge: 'AI ASSISTANT',
      action: () => {
        onNavigateTab('ai');
      }
    },
    {
      type: 'dynamic-gap',
      category: 'ACTIONS',
      id: 'dyn-gap-analysis',
      label: `Discover Research Gaps in "${query.trim()}"`,
      meta: 'Detect unexplored methodological white spaces and candidate voids',
      icon: IconGaps,
      badge: 'FRONTIER',
      action: () => {
        onNavigateTab('gaps');
      }
    }
  ] : [];

  // Filter commands by text and category
  const filteredCommands = allCommands.filter(item => {
    if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
      return false;
    }
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.label.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q);
  });

  // Combined list for keyboard navigation
  const allListItems = [
    ...dynamicQueryActions,
    ...filteredCommands,
    ...(categoryFilter === 'ALL' || categoryFilter === 'PAPERS' ? paperResults : [])
  ];

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(allListItems.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + allListItems.length) % Math.max(allListItems.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = allListItems[selectedIndex];
      if (selected) {
        executeItem(selected);
      } else if (query.trim() && onSearch) {
        onSearch(query.trim());
        onClose();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const cats = ['ALL', 'ACTIONS', 'NAV', 'PAPERS'];
      const nextIdx = (cats.indexOf(categoryFilter) + 1) % cats.length;
      setCategoryFilter(cats[nextIdx]);
      setSelectedIndex(0);
    }
  };

  const executeItem = (item) => {
    if (item.type === 'nav') {
      onNavigateTab(item.tab);
    } else if (item.type === 'paper') {
      onSelectPaper(item.paperId);
    } else if (item.action) {
      item.action();
    }
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200, alignItems: 'flex-start', paddingTop: '8vh' }}>
      <div 
        className="modal-card" 
        onClick={(e) => e.stopPropagation()} 
        style={{
          maxWidth: '680px',
          width: '92%',
          padding: 0,
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)'
        }}
      >
        {/* Top Input Well */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '14px 18px',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          gap: '12px'
        }}>
          <div style={{ color: 'var(--accent)', display: 'flex', alignItems: 'center' }}>
            <IconSearch size={20} />
          </div>

          <input
            ref={inputRef}
            type="text"
            className="form-input"
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              fontSize: '15px',
              padding: 0,
              boxShadow: 'none',
              outline: 'none',
              color: 'var(--text-main)',
              height: '32px'
            }}
            placeholder="Type a research question, command, or paper title..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />

          <kbd style={{
            fontSize: '11px',
            fontWeight: 700,
            backgroundColor: 'var(--bg-alt)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-xs)',
            padding: '2px 7px',
            color: 'var(--text-muted)',
            fontFamily: 'inherit'
          }}>
            ESC
          </kbd>
        </div>

        {/* Category Filter Pills Bar */}
        <div style={{
          display: 'flex',
          gap: '6px',
          padding: '8px 18px',
          backgroundColor: 'var(--bg-main)',
          borderBottom: '1px solid var(--border-color)',
          overflowX: 'auto',
          scrollbarWidth: 'none'
        }}>
          {[
            { id: 'ALL', label: 'All Commands' },
            { id: 'ACTIONS', label: 'Actions & Shortcuts' },
            { id: 'NAV', label: 'Navigation' },
            { id: 'PAPERS', label: 'Publications' }
          ].map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryFilter(cat.id);
                setSelectedIndex(0);
              }}
              style={{
                fontSize: '11px',
                fontWeight: categoryFilter === cat.id ? 700 : 500,
                padding: '3px 10px',
                borderRadius: 'var(--radius-xs)',
                border: categoryFilter === cat.id ? '1px solid var(--text-main)' : '1px solid var(--border-color)',
                backgroundColor: categoryFilter === cat.id ? 'var(--accent)' : 'transparent',
                color: categoryFilter === cat.id ? 'var(--text-inverse)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.12s ease'
              }}
            >
              {cat.label}
            </button>
          ))}
          <span style={{ fontSize: '11px', color: 'var(--text-subtle)', marginLeft: 'auto', alignSelf: 'center' }}>
            <kbd style={{ fontSize: '10px' }}>Tab</kbd> to cycle
          </span>
        </div>

        {/* Results List */}
        <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '6px 0' }}>
          
          {/* Dynamic Search / AI Actions Section */}
          {dynamicQueryActions.length > 0 && (
            <div style={{ marginBottom: '6px' }}>
              <div style={{
                fontSize: '10.5px',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '6px 18px 2px 18px'
              }}>
                Instant Research Execution
              </div>

              {dynamicQueryActions.map((item, idx) => {
                const isSelected = selectedIndex === idx;
                const IconComp = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => executeItem(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    style={{
                      padding: '10px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                      backgroundColor: isSelected ? 'var(--bg-surface-elevated)' : 'transparent',
                      borderLeft: isSelected ? '3px solid var(--accent)' : '3px solid transparent',
                      transition: 'background-color 0.1s ease'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '28px',
                      height: '28px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg-alt)',
                      color: 'var(--accent)',
                      flexShrink: 0
                    }}>
                      <IconComp size={15} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.meta}
                      </div>
                    </div>

                    <span className="tag tag-accent" style={{ fontSize: '9.5px', padding: '1px 6px' }}>
                      {item.badge}
                    </span>
                    {isSelected && (
                      <kbd style={{ fontSize: '11px', color: 'var(--text-muted)' }}>↵ Run</kbd>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Standard Navigation & Workspace Actions */}
          {filteredCommands.length > 0 && (
            <div>
              <div style={{
                fontSize: '10.5px',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '8px 18px 4px 18px',
                borderTop: dynamicQueryActions.length > 0 ? '1px solid var(--border-color)' : 'none'
              }}>
                Commands & Shortcuts
              </div>

              {filteredCommands.map((item, idx) => {
                const globalIdx = dynamicQueryActions.length + idx;
                const isSelected = selectedIndex === globalIdx;
                const IconComp = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => executeItem(item)}
                    onMouseEnter={() => setSelectedIndex(globalIdx)}
                    style={{
                      padding: '9px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                      backgroundColor: isSelected ? 'var(--bg-surface-elevated)' : 'transparent',
                      borderLeft: isSelected ? '3px solid var(--accent)' : '3px solid transparent',
                      transition: 'background-color 0.1s ease'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '28px',
                      height: '28px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg-alt)',
                      color: 'var(--text-muted)',
                      flexShrink: 0
                    }}>
                      <IconComp size={15} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.meta}
                      </div>
                    </div>

                    <span className="tag" style={{ fontSize: '9.5px', padding: '1px 6px' }}>
                      {item.badge}
                    </span>

                    {isSelected && (
                      <kbd style={{ fontSize: '11px', color: 'var(--text-muted)' }}>↵ Select</kbd>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Paper Search Section */}
          {(categoryFilter === 'ALL' || categoryFilter === 'PAPERS') && query.trim().length >= 2 && (
            <div>
              <div style={{
                fontSize: '10.5px',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '10px 18px 4px 18px',
                borderTop: '1px solid var(--border-color)',
                marginTop: '6px'
              }}>
                Matching Scholarly Publications {loadingPapers ? '(Searching...)' : `(${paperResults.length})`}
              </div>

              {paperResults.length === 0 && !loadingPapers ? (
                <div style={{ padding: '10px 18px', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  No indexed papers found matching "{query}".
                </div>
              ) : (
                paperResults.map((item, idx) => {
                  const globalIdx = dynamicQueryActions.length + filteredCommands.length + idx;
                  const isSelected = selectedIndex === globalIdx;
                  return (
                    <div
                      key={item.id}
                      onClick={() => executeItem(item)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      style={{
                        padding: '9px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        cursor: 'pointer',
                        backgroundColor: isSelected ? 'var(--bg-surface-elevated)' : 'transparent',
                        borderLeft: isSelected ? '3px solid #3b82f6' : '3px solid transparent',
                        transition: 'background-color 0.1s ease'
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '28px',
                        height: '28px',
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg-alt)',
                        color: 'var(--accent)',
                        flexShrink: 0
                      }}>
                        <IconPaper size={15} />
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.meta}
                        </div>
                      </div>

                      {isSelected && (
                        <kbd style={{ fontSize: '11px', color: 'var(--text-muted)' }}>↵ Inspect</kbd>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {allListItems.length === 0 && !loadingPapers && (
            <div style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No matching commands or papers. Try typing a different keyword or press <kbd>ESC</kbd>.
            </div>
          )}
        </div>

        {/* Command Surface Footer */}
        <div style={{
          padding: '10px 18px',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-alt)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11px',
          color: 'var(--text-muted)'
        }}>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
            <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
            <span><kbd>↵</kbd> Execute</span>
            <span><kbd>Tab</kbd> Filter</span>
            <span><kbd>ESC</kbd> Close</span>
          </div>
          <div>ResearchScope Command Center (⌘K)</div>
        </div>
      </div>
    </div>
  );
}
