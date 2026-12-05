import React, { useState, useEffect, lazy, Suspense } from 'react';
import Header from './components/Header';
import DashboardView from './components/DashboardView';
const PapersView = lazy(() => import('./components/PapersView'));
const ResearchGapsView = lazy(() => import('./components/ResearchGapsView'));
const PaperComparisonView = lazy(() => import('./components/PaperComparisonView'));
const ConnectionsView = lazy(() => import('./components/ConnectionsView'));
const WorkspaceView = lazy(() => import('./components/WorkspaceView'));
const AuthorsView = lazy(() => import('./components/AuthorsView'));
const InstitutionsView = lazy(() => import('./components/InstitutionsView'));
const TopicsView = lazy(() => import('./components/TopicsView'));
const CitationsView = lazy(() => import('./components/CitationsView'));
const SavedPapersView = lazy(() => import('./components/SavedPapersView'));
const AiAssistantView = lazy(() => import('./components/AiAssistantView'));
import PaperDetailModal from './components/PaperDetailModal';
import CitationModal from './components/CitationModal';
import CommandPalette from './components/CommandPalette';
import AuthModal from './components/AuthModal';
import TopicAlertsModal from './components/TopicAlertsModal';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
import PdfReaderModal from './components/PdfReaderModal';
import { fetchLandscape, fetchPaperById, getStoredAuth, fetchCurrentUser, logoutUser } from './api/client';
import { useToast } from './components/Toast';

export default function App() {
  const toast = useToast();

  // Read URL query parameters on initial mount
  const getInitialUrlState = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      return {
        tab: params.get('tab') || 'dashboard',
        query: params.get('q') || ''
      };
    } catch {
      return { tab: 'dashboard', query: '' };
    }
  };

  const initialUrlState = getInitialUrlState();
  const [activeTab, setActiveTab] = useState(initialUrlState.tab);
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [currentQuery, setCurrentQuery] = useState(initialUrlState.query);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [citePaper, setCitePaper] = useState(null);
  const [aiTargetPaper, setAiTargetPaper] = useState(null);
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [globalPdfPaper, setGlobalPdfPaper] = useState(null);

  // Authenticated User & Scholarly Profile State
  const [currentUser, setCurrentUser] = useState(() => {
    const auth = getStoredAuth();
    return auth?.user || auth || null;
  });
  const [authModalState, setAuthModalState] = useState({ isOpen: false, mode: 'login' });

  // Load existing session or default researcher on mount if not in storage
  useEffect(() => {
    if (!currentUser) {
      fetchCurrentUser()
        .then(user => {
          if (user) setCurrentUser(user);
        })
        .catch(() => {});
    }
  }, []);

  const handleOpenAuthModal = (mode = 'login') => {
    setAuthModalState({ isOpen: true, mode });
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    setAuthModalState({ isOpen: false, mode: 'login' });
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    toast.info('You have signed out of your research workspace.');
  };

  // Global Scholarly Hotkeys: ⌘K (Command Palette), ? (Keyboard Shortcuts Cheatsheet)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeEl = document.activeElement;
      const isInput = activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
        return;
      }

      if (!isInput) {
        if (e.key === '?' || (e.shiftKey && e.key === '/')) {
          e.preventDefault();
          setShortcutsModalOpen(prev => !prev);
          return;
        }
        if (e.key === 'Escape') {
          setShortcutsModalOpen(false);
          setCommandPaletteOpen(false);
          setIsAlertsModalOpen(false);
          setCitePaper(null);
          setGlobalPdfPaper(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Sync state to URL without reloading
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (activeTab && activeTab !== 'dashboard') {
        params.set('tab', activeTab);
      } else {
        params.delete('tab');
      }

      if (currentQuery && currentQuery.trim()) {
        params.set('q', currentQuery.trim());
      } else {
        params.delete('q');
      }

      const queryString = params.toString();
      const newUrl = queryString ? `${window.location.pathname}?${queryString}` : window.location.pathname;
      window.history.replaceState({ tab: activeTab, q: currentQuery }, '', newUrl);
    } catch {
      // ignore
    }
  }, [activeTab, currentQuery]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = (e) => {
      const params = new URLSearchParams(window.location.search);
      const targetTab = params.get('tab') || 'dashboard';
      const targetQuery = params.get('q') || '';
      setActiveTab(targetTab);
      setCurrentQuery(targetQuery);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Dark / Light Theme state
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('researchscope_theme');
      if (saved) return saved;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('researchscope_theme', theme);
      document.documentElement.setAttribute('data-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Comparison tray state: store selected paper IDs for side-by-side comparison
  const [comparisonIds, setComparisonIds] = useState(() => {
    try {
      const saved = localStorage.getItem('researchscope_comparison_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('researchscope_comparison_ids', JSON.stringify(comparisonIds));
    } catch {
      // ignore
    }
  }, [comparisonIds]);

  const handleToggleCompare = (paperId) => {
    const idStr = String(paperId);
    setComparisonIds(prev => {
      if (prev.includes(idStr)) {
        toast.info('Removed paper from comparison tray.');
        return prev.filter(id => id !== idStr);
      } else {
        if (prev.length >= 4) {
          toast.warning('Comparison limit reached: maximum 4 papers can be evaluated concurrently.');
          return prev;
        }
        toast.success(`Paper added to comparison tray (${prev.length + 1}/4).`);
        return [...prev, idStr];
      }
    });
  };

  const handleRemoveFromCompare = (paperId) => {
    const idStr = String(paperId);
    setComparisonIds(prev => prev.filter(id => id !== idStr));
    toast.info('Paper removed from comparison.');
  };

  const handleClearCompare = () => {
    setComparisonIds([]);
    toast.info('Comparison tray cleared.');
  };

  const loadLandscape = (query = '') => {
    setLoadingSummary(true);
    fetchLandscape(query)
      .then((data) => {
        setSummary(data);
      })
      .catch((err) => console.error('Failed to load research landscape:', err))
      .finally(() => setLoadingSummary(false));
  };

  useEffect(() => {
    // Initial page load reads existing database landscape immediately
    loadLandscape('');
  }, []);

  const handleGlobalSearch = (query) => {
    setCurrentQuery(query);
    loadLandscape(query);
    setActiveTab('dashboard');
  };

  const handleSelectPaper = async (paperId) => {
    try {
      const paper = await fetchPaperById(paperId);
      setSelectedPaper(paper);
    } catch (err) {
      console.error('Failed to load paper detail:', err);
    }
  };

  return (
    <div className="app-container">
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onSearch={handleGlobalSearch} 
        comparisonCount={comparisonIds.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        currentUser={currentUser}
        onOpenAuthModal={handleOpenAuthModal}
        onLogout={handleLogout}
        onOpenAlerts={() => setIsAlertsModalOpen(true)}
        onOpenShortcuts={() => setShortcutsModalOpen(true)}
      />

      <main className="main-content">
        <Suspense fallback={<div className="panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading research module...</div>}>
        {/* 1. Overview & Trends */}
        {activeTab === 'dashboard' && (
          <DashboardView 
            summary={summary} 
            loading={loadingSummary}
            onSelectPaper={handleSelectPaper} 
            onSelectTopic={() => setActiveTab('topics')}
            onSearch={handleGlobalSearch}
            onAddToCompare={handleToggleCompare}
            onOpenCite={(paper) => setCitePaper(paper)}
          />
        )}

        {/* 2. Papers Explorer */}
        {activeTab === 'papers' && (
          <PapersView 
            onSelectPaper={handleSelectPaper} 
            onAddToCompare={handleToggleCompare}
            comparisonIds={comparisonIds}
            onOpenCite={(paper) => setCitePaper(paper)}
          />
        )}

        {/* 3. Research Gap Intelligence */}
        {activeTab === 'gaps' && (
          <ResearchGapsView 
            onSelectPaper={handleSelectPaper} 
          />
        )}

        {/* 4. Interactive Knowledge Graph */}
        {activeTab === 'connections' && (
          <ConnectionsView 
            onSelectPaper={handleSelectPaper} 
            onAddToCompare={handleToggleCompare}
            onOpenCite={(paper) => setCitePaper(paper)}
          />
        )}

        {/* 5. Paper Comparison Lab */}
        {activeTab === 'comparison' && (
          <PaperComparisonView 
            initialPaperIds={comparisonIds}
            onSelectPaper={handleSelectPaper}
            onRemovePaper={handleRemoveFromCompare}
            onClearAll={handleClearCompare}
          />
        )}

        {/* 6. Authenticated Workspace */}
        {activeTab === 'workspace' && (
          <WorkspaceView 
            onSelectPaper={handleSelectPaper} 
            onOpenAuthModal={handleOpenAuthModal}
            currentUser={currentUser}
            setActiveTab={setActiveTab}
            onRunSearch={handleGlobalSearch}
            onLoadComparison={(ids) => {
              setComparisonIds(ids);
              setActiveTab('comparison');
            }}
            onOpenCite={(paper) => setCitePaper(paper)}
          />
        )}

        {/* 7. AI Research Assistant (Grounded RAG & Source Verification) */}
        {activeTab === 'ai' && (
          <AiAssistantView 
            onSelectPaper={handleSelectPaper} 
            initialPaper={aiTargetPaper}
            setActiveTab={setActiveTab}
          />
        )}

        {/* Supporting Views (Preserved 100%) */}
        {activeTab === 'authors' && (
          <AuthorsView onSelectPaper={handleSelectPaper} />
        )}

        {activeTab === 'institutions' && (
          <InstitutionsView />
        )}

        {activeTab === 'topics' && (
          <TopicsView />
        )}

        {activeTab === 'citations' && (
          <CitationsView onSelectPaper={handleSelectPaper} />
        )}

        {activeTab === 'saved' && (
          <SavedPapersView onSelectPaper={handleSelectPaper} />
        )}
        </Suspense>
      </main>

      {/* Floating Comparison Tray Shortcut when papers are selected and not currently on comparison tab */}
      {comparisonIds.length > 0 && activeTab !== 'comparison' && (
        <div className="floating-comparison-tray">
          <div>
            <span style={{ fontWeight: 700, fontSize: '13px' }}>
              Comparison Tray: {comparisonIds.length} / 4 papers selected
            </span>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setActiveTab('comparison')}
          >
            Open Comparison Lab
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleClearCompare}
            style={{ color: 'var(--text-muted)', borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-alt)' }}
          >
            Clear
          </button>
        </div>
      )}

      {/* Detailed Paper Modal */}
      <PaperDetailModal 
        paper={selectedPaper} 
        onClose={() => setSelectedPaper(null)} 
        onSelectPaper={handleSelectPaper}
        onAddToCompare={handleToggleCompare}
        comparisonIds={comparisonIds}
        onOpenCite={(paper) => setCitePaper(paper)}
        onAskAi={(paper) => {
          setAiTargetPaper(paper);
          setSelectedPaper(null);
          setActiveTab('ai');
        }}
      />

      {/* 1-Click Multi-Format Citation Modal (APA, MLA, Chicago, IEEE, Harvard, BibTeX, COinS) */}
      <CitationModal
        paper={citePaper}
        isOpen={Boolean(citePaper)}
        onClose={() => setCitePaper(null)}
      />

      {/* Global Scholarly Command Palette (⌘K / Ctrl+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          setCommandPaletteOpen(false);
        }}
        onSelectPaper={(paperId) => {
          handleSelectPaper(paperId);
          setCommandPaletteOpen(false);
        }}
        onToggleTheme={handleToggleTheme}
        currentTheme={theme}
        onSearch={handleGlobalSearch}
        onOpenAlerts={() => setIsAlertsModalOpen(true)}
        onOpenAuthModal={handleOpenAuthModal}
        onOpenShortcuts={() => setShortcutsModalOpen(true)}
      />

      {/* Topic Alerts & Research Monitoring Modal */}
      <TopicAlertsModal
        isOpen={isAlertsModalOpen}
        onClose={() => setIsAlertsModalOpen(false)}
        onSelectPaper={handleSelectPaper}
      />

      {/* User Login, Sign Up & Scholarly Onboarding Modal */}
      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        onClose={() => setAuthModalState(prev => ({ ...prev, isOpen: false }))}
        onAuthSuccess={handleAuthSuccess}
        currentUser={currentUser}
      />

      {/* Global Academic Keyboard Shortcuts Modal (?) */}
      <KeyboardShortcutsModal
        isOpen={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
      />

      {/* Global Open-Access PDF Reader Modal */}
      {globalPdfPaper && (
        <PdfReaderModal
          paper={globalPdfPaper}
          onClose={() => setGlobalPdfPaper(null)}
          onOpenCite={(p) => setCitePaper(p)}
          onOpenAiAssistant={(p) => {
            setAiTargetPaper(p);
            setActiveTab('ai');
            setGlobalPdfPaper(null);
          }}
        />
      )}
    </div>
  );
}
