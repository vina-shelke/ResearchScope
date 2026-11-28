import React from 'react';
import { 
  IconPlus, 
  IconSearch, 
  IconBookOpen, 
  IconGaps,
  IconSparkles,
  IconWorkspace
} from '../Icons';

export default function WorkspaceQuickActions({
  activeWorkspaceTab,
  onNewProject,
  onFindPapers,
  onStartLiteratureReview,
  onAnalyzeGap,
  onOpenAiAssistant,
  onOpenTeams
}) {
  const actions = [
    {
      id: 'new-project',
      label: 'New Project',
      description: 'Create a structured project folder',
      icon: IconPlus,
      onClick: onNewProject,
      isActive: activeWorkspaceTab === 'projects'
    },
    {
      id: 'find-papers',
      label: 'Find Papers',
      description: 'Search & bookmark papers to workspace',
      icon: IconSearch,
      onClick: onFindPapers,
      highlight: true
    },
    {
      id: 'ai-assistant',
      label: 'AI Assistant',
      description: 'Paper Q&A, limitations & synthesis',
      icon: IconSparkles,
      onClick: onOpenAiAssistant
    },
    {
      id: 'literature-review',
      label: 'Literature Review',
      description: 'Synthesize bibliography & review notes',
      icon: IconBookOpen,
      onClick: onStartLiteratureReview,
      isActive: activeWorkspaceTab === 'reviews'
    },
    {
      id: 'analyze-gap',
      label: 'Analyze Gap',
      description: 'Discover candidate research voids',
      icon: IconGaps,
      onClick: onAnalyzeGap,
      isActive: activeWorkspaceTab === 'gaps'
    },
    {
      id: 'research-teams',
      label: 'Research Teams',
      description: 'Collaborative matrix & review consensus',
      icon: IconWorkspace,
      onClick: onOpenTeams,
      isActive: activeWorkspaceTab === 'teams'
    }
  ];

  return (
    <div className="workspace-quick-actions panel" style={{
      padding: '14px 18px',
      marginBottom: '20px',
      backgroundColor: 'var(--bg-surface)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border-color)',
      boxShadow: 'var(--shadow-subtle)'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
        marginBottom: '10px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-main)',
            backgroundColor: 'var(--bg-alt)',
            padding: '2px 8px',
            borderRadius: 'var(--radius-xs)',
            border: '1px solid var(--border-color)'
          }}>
            Quick Actions
          </span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            One-click shortcuts — accessible anytime without leaving your workspace
          </span>
        </div>

        <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
          Active View: <strong style={{ color: 'var(--text-main)', textTransform: 'capitalize' }}>{activeWorkspaceTab || 'Reading Tracker'}</strong>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
        gap: '10px'
      }}>
        {actions.map(act => {
          const IconComponent = act.icon;
          const isCurrent = act.isActive;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.onClick}
              className={isCurrent ? 'btn btn-primary' : act.highlight ? 'btn btn-secondary' : 'btn btn-secondary'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                textAlign: 'left',
                justifyContent: 'flex-start',
                width: '100%',
                minWidth: 0,
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                borderColor: isCurrent ? 'var(--text-main)' : act.highlight ? 'var(--accent-border)' : 'var(--border-color)',
                boxShadow: isCurrent ? 'var(--shadow-xs)' : 'none',
                position: 'relative'
              }}
              title={act.description}
            >
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: isCurrent ? 'var(--text-inverse)' : act.highlight ? 'var(--accent)' : 'var(--text-muted)'
              }}>
                <IconComponent size={14} />
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, flex: 1 }}>
                <span style={{
                  fontSize: '12.5px',
                  fontWeight: isCurrent ? 800 : 600,
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                  color: isCurrent ? 'var(--text-inverse)' : 'var(--text-main)'
                }}>
                  {act.label}
                </span>
                <span style={{
                  fontSize: '10px',
                  opacity: isCurrent ? 0.9 : 0.75,
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                  color: isCurrent ? 'var(--text-inverse)' : 'var(--text-muted)'
                }}>
                  {act.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
