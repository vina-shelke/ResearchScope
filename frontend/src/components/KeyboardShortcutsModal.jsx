import React from 'react';
import { IconClose, IconKeyboard } from './Icons';

export default function KeyboardShortcutsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const shortcutGroups = [
    {
      category: 'Global & Navigation',
      shortcuts: [
        { keys: ['⌘', 'K'], label: 'Open Command Palette & Literature Search' },
        { keys: ['?'], label: 'Show this Keyboard Shortcuts cheatsheet' },
        { keys: ['Esc'], label: 'Close open modal, drawer, or search tray' },
        { keys: ['G', 'W'], label: 'Quick Jump: Research Workspace' },
        { keys: ['G', 'P'], label: 'Quick Jump: Papers & Literature' },
        { keys: ['G', 'A'], label: 'Quick Jump: AI Research Assistant' },
        { keys: ['G', 'G'], label: 'Quick Jump: Research Gaps & Frontiers' },
      ]
    },
    {
      category: 'Literature Discovery & Workspace',
      shortcuts: [
        { keys: ['B'], label: 'Save / Bookmark highlighted paper to library' },
        { keys: ['C'], label: 'Add / Remove paper from Comparison Tray' },
        { keys: ['O'], label: 'Open full paper details & abstract modal' },
        { keys: ['P'], label: 'Open Open-Access PDF Reader (when available)' },
        { keys: ['Shift', 'C'], label: 'Generate multi-format citation (BibTeX, APA)' },
        { keys: ['/'], label: 'Focus literature search bar' }
      ]
    },
    {
      category: 'AI Research Assistant',
      shortcuts: [
        { keys: ['⌘', '/'], label: 'Focus AI Research Assistant question prompt' },
        { keys: ['⌘', '↵'], label: 'Submit research prompt or synthesis query' },
        { keys: ['1', '2', '3'], label: 'Toggle explanation mode: Beginner / Academic / Technical' }
      ]
    }
  ];

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200 }}>
      <div 
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '620px',
          width: '94%',
          maxHeight: '85vh',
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
        {/* Header */}
        <div style={{
          padding: '18px 24px 14px 24px',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '26px',
              height: '26px',
              borderRadius: '6px',
              backgroundColor: 'rgba(59, 130, 246, 0.12)',
              color: 'var(--accent)'
            }}>
              <IconKeyboard size={16} />
            </span>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 800, margin: 0, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                Academic Keyboard Shortcuts
              </h2>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Fast-track your literature discovery, annotation, and synthesis workflows
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ width: '30px', height: '30px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="Close"
          >
            <IconClose size={14} />
          </button>
        </div>

        {/* Shortcuts List */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {shortcutGroups.map((group) => (
            <div key={group.category}>
              <div style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span>{group.category}</span>
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {group.shortcuts.map((sc, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-alt)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <span style={{ fontSize: '12.5px', color: 'var(--text-main)', fontWeight: 500 }}>
                      {sc.label}
                    </span>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                      {sc.keys.map((k, kIdx) => (
                        <kbd
                          key={kIdx}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: '22px',
                            height: '22px',
                            padding: '0 6px',
                            fontSize: '11px',
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                            fontWeight: 700,
                            color: 'var(--text-main)',
                            backgroundColor: 'var(--bg-surface-elevated)',
                            border: '1px solid var(--border-color)',
                            borderBottom: '2px solid var(--border-color)',
                            borderRadius: '4px',
                            boxShadow: 'var(--shadow-xs)'
                          }}
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Note */}
        <div style={{
          padding: '12px 24px',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-alt)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11.5px',
          color: 'var(--text-muted)'
        }}>
          <span>Press <kbd style={{ padding: '1px 5px', borderRadius: '3px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)', fontWeight: 700 }}>?</kbd> anywhere to open this dialog</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} style={{ fontSize: '11.5px' }}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
