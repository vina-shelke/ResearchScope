import React, { useState, useEffect } from 'react';
import { 
  fetchUserAlerts, 
  subscribeAlert, 
  deleteAlert, 
  fetchAlertNotifications,
  runAlertsNow,
  savePaperToWorkspace
} from '../api/client';
import { useToast } from './Toast';
import { 
  IconAlert, 
  IconClose, 
  IconPlus, 
  IconCheck, 
  IconSearch, 
  IconSparkles, 
  IconBookmark 
} from './Icons';

export default function TopicAlertsModal({
  isOpen,
  onClose,
  onSelectPaper,
  onAlertCountChange
}) {
  const toast = useToast();
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('subscriptions'); // 'subscriptions' or 'notifications'

  // New Alert Form State
  const [newQuery, setNewQuery] = useState('');
  const [newFreq, setNewFreq] = useState('WEEKLY');
  const [subscribing, setSubscribing] = useState(false);
  const [runningCheck, setRunningCheck] = useState(false);
  const [savedPaperIds, setSavedPaperIds] = useState([]);

  const handleRunChecksNow = async () => {
    setRunningCheck(true);
    try {
      const res = await runAlertsNow();
      await loadAlertsData();
      toast.success(`Checked ${res.checkedAlerts || 0} alerts (${res.totalMatches || 0} matching papers found).`);
      setActiveTab('notifications');
    } catch (err) {
      toast.error(err.message || 'Failed to run scheduled alert check.');
    } finally {
      setRunningCheck(false);
    }
  };

  const loadAlertsData = async () => {
    setLoading(true);
    try {
      const [alertList, notifList] = await Promise.all([
        fetchUserAlerts().catch(() => []),
        fetchAlertNotifications().catch(() => [])
      ]);
      setAlerts(alertList || []);
      setNotifications(notifList || []);
      if (onAlertCountChange) {
        onAlertCountChange((alertList || []).length);
      }
    } catch (err) {
      console.error('Failed to load topic alerts data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAlertsData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!newQuery.trim()) {
      toast.warning('Please enter a topic keyword or research question.');
      return;
    }

    setSubscribing(true);
    try {
      const created = await subscribeAlert({
        query: newQuery.trim(),
        frequency: newFreq
      });
      setAlerts(prev => [created, ...prev]);
      setNewQuery('');
      toast.success(`Subscribed to topic alert: "${newQuery.trim()}"`);
      if (onAlertCountChange) {
        onAlertCountChange(alerts.length + 1);
      }
    } catch (err) {
      console.error('Failed to subscribe alert:', err);
      toast.error(err.message || 'Failed to create topic alert.');
    } finally {
      setSubscribing(false);
    }
  };

  const handleDelete = async (id, query) => {
    try {
      await deleteAlert(id);
      const next = alerts.filter(a => a.id !== id);
      setAlerts(next);
      toast.info(`Unsubscribed from "${query}".`);
      if (onAlertCountChange) {
        onAlertCountChange(next.length);
      }
    } catch (err) {
      console.error('Failed to delete alert:', err);
      toast.error('Failed to remove topic alert.');
    }
  };

  const handleSaveToWorkspace = async (paper) => {
    try {
      await savePaperToWorkspace({
        paperId: paper.paperId || paper.id,
        collectionName: 'Topic Alert Finds',
        notes: `Automatically discovered from topic alert tracking.`
      });
      setSavedPaperIds(prev => [...prev, paper.paperId || paper.id]);
      toast.success(`Saved "${(paper.title || 'Paper').substring(0, 35)}..." to reading tracker.`);
    } catch (err) {
      console.error('Failed to save paper:', err);
      toast.error('Failed to save paper to workspace.');
    }
  };

  const suggestedTopics = [
    'Transformer Architectures',
    'Adversarial Machine Learning',
    'CRISPR-Cas9 Base Editing',
    'Quantum Computing',
    'Zero-Shot Transfer Learning',
    'Multimodal Foundation Models'
  ];

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-card"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '680px',
          width: '94%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-modal)',
          border: '1px solid var(--border-color)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: '20px 24px 16px 24px',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: 'var(--danger)'
              }}>
                <IconAlert size={14} />
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Academic Literature Monitoring
              </span>
            </div>
            <h2 style={{ fontSize: '19px', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
              Topic Alerts & Research Notifications
            </h2>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.4' }}>
              Track emerging preprints and newly published papers across OpenAlex, Crossref, and Semantic Scholar without manual searches.
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            title="Close"
          >
            <IconClose size={14} />
          </button>
        </div>

        {/* Sub-Tabs: Subscriptions vs Recent Notifications */}
        <div style={{
          display: 'flex',
          gap: '4px',
          backgroundColor: 'var(--bg-main)',
          padding: '4px 12px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <button
            type="button"
            onClick={() => setActiveTab('subscriptions')}
            style={{
              padding: '8px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'subscriptions' ? 700 : 500,
              color: activeTab === 'subscriptions' ? 'var(--text-main)' : 'var(--text-muted)',
              backgroundColor: activeTab === 'subscriptions' ? 'var(--bg-surface)' : 'transparent',
              border: activeTab === 'subscriptions' ? '1px solid var(--border-color)' : '1px solid transparent',
              borderRadius: 'var(--radius-xs)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>Active Subscriptions</span>
            <span className="tag" style={{ fontSize: '10px', padding: '1px 5px' }}>{alerts.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            style={{
              padding: '8px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'notifications' ? 700 : 500,
              color: activeTab === 'notifications' ? 'var(--text-main)' : 'var(--text-muted)',
              backgroundColor: activeTab === 'notifications' ? 'var(--bg-surface)' : 'transparent',
              border: activeTab === 'notifications' ? '1px solid var(--border-color)' : '1px solid transparent',
              borderRadius: 'var(--radius-xs)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>Recent Literature Feed</span>
            <span className="tag tag-accent" style={{ fontSize: '10px', padding: '1px 5px' }}>{notifications.length}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRunChecksNow}
            disabled={runningCheck || alerts.length === 0}
            style={{ marginLeft: 'auto', fontSize: '11.5px', padding: '4px 10px' }}
          >
            {runningCheck ? 'Checking...' : 'Check Alerts Now'}
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>

          {/* TAB 1: SUBSCRIPTIONS & NEW ALERT FORM */}
          {activeTab === 'subscriptions' && (
            <div>
              {/* Educational Explanation Box */}
              <div style={{
                padding: '12px 16px',
                backgroundColor: 'var(--bg-main)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '18px',
                fontSize: '12.5px',
                color: 'var(--text-muted)',
                lineHeight: '1.5'
              }}>
                <strong style={{ color: 'var(--text-main)', display: 'block', marginBottom: '2px' }}>
                  What is the purpose of Topic Alerts?
                </strong>
                Instead of having to manually search ResearchScope every day, setting up an alert lets our background crawler monitor new papers, preprints, and citation acceleration in your exact research niche and notify you automatically.
              </div>

              {/* Subscribe Form */}
              <form onSubmit={handleSubscribe} style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Add New Topic to Follow
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    required
                    className="form-input"
                    style={{ flex: '1 1 240px', minWidth: 0, fontSize: '13px', height: '40px' }}
                    placeholder="Enter research topic, methodology, or problem (e.g. Diffusion Models in Drug Discovery)..."
                    value={newQuery}
                    onChange={(e) => setNewQuery(e.target.value)}
                  />

                  <select
                    value={newFreq}
                    onChange={(e) => setNewFreq(e.target.value)}
                    className="form-input"
                    style={{ width: 'auto', minWidth: '120px', height: '40px', fontSize: '12.5px', padding: '0 12px', cursor: 'pointer' }}
                  >
                    <option value="WEEKLY">Weekly Digest</option>
                    <option value="DAILY">Daily Digest</option>
                    <option value="REALTIME">Immediate Alert</option>
                  </select>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ height: '40px', padding: '0 18px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    disabled={subscribing}
                  >
                    <IconPlus size={14} />
                    <span>{subscribing ? 'Subscribing...' : 'Subscribe'}</span>
                  </button>
                </div>

                {/* Suggested Topic Chips */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-subtle)', fontWeight: 600 }}>Quick topics:</span>
                  {suggestedTopics.map(topic => (
                    <button
                      key={topic}
                      type="button"
                      className="tag"
                      style={{ cursor: 'pointer', fontSize: '10.5px' }}
                      onClick={() => setNewQuery(topic)}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </form>

              {/* Active Subscriptions List */}
              <div style={{ marginTop: '10px' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '10px' }}>
                  Your Active Topic Subscriptions ({alerts.length})
                </div>

                {alerts.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '30px 16px',
                    backgroundColor: 'var(--bg-main)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px dashed var(--border-color)',
                    fontSize: '13px',
                    color: 'var(--text-muted)'
                  }}>
                    No active topic subscriptions. Enter a research topic above to start monitoring incoming literature.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {alerts.map(a => (
                      <div
                        key={a.id}
                        style={{
                          padding: '12px 16px',
                          backgroundColor: 'var(--bg-main)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px'
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-main)', wordBreak: 'break-word' }}>
                            {a.query}
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Frequency: <strong>{a.frequency || 'WEEKLY'}</strong> • Active tracking
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ color: 'var(--danger)', fontSize: '11.5px', padding: '3px 10px', flexShrink: 0 }}
                          onClick={() => handleDelete(a.id, a.query)}
                        >
                          Unsubscribe
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: RECENT MATCHING NOTIFICATIONS FEED */}
          {activeTab === 'notifications' && (
            <div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                Newly indexed academic literature matching your active subscriptions:
              </div>

              {notifications.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '36px 16px',
                  backgroundColor: 'var(--bg-main)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px dashed var(--border-color)',
                  fontSize: '13px',
                  color: 'var(--text-muted)'
                }}>
                  No unread alerts. Newly published literature matching your followed topics will be listed here automatically.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {notifications.map((item, idx) => {
                    const isSaved = savedPaperIds.includes(item.paperId || item.id);
                    return (
                      <div
                        key={idx}
                        style={{
                          padding: '14px 16px',
                          backgroundColor: 'var(--bg-main)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span className="tag tag-accent" style={{ fontSize: '10.5px', marginBottom: '4px' }}>
                              Matched: {item.matchedQuery || item.topic || 'Subscribed Field'}
                            </span>
                            <div
                              style={{
                                fontSize: '13.5px',
                                fontWeight: 700,
                                color: 'var(--text-main)',
                                cursor: 'pointer',
                                lineHeight: '1.4',
                                wordBreak: 'break-word',
                                marginTop: '2px'
                              }}
                              onClick={() => {
                                if (onSelectPaper) {
                                  onSelectPaper(item.paperId || item.id);
                                  onClose();
                                }
                              }}
                            >
                              {item.title}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                              {item.venue ? `${item.venue} • ` : ''}{item.publicationYear || 'Recent'} • {item.citationCount || 0} citations
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '11px', padding: '3px 9px', flexShrink: 0 }}
                            onClick={() => handleSaveToWorkspace(item)}
                            disabled={isSaved}
                          >
                            {isSaved ? <><IconCheck size={11} /> Saved</> : <><IconBookmark size={11} /> Save</>}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '12px 24px',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface-elevated)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11.5px',
          color: 'var(--text-muted)'
        }}>
          <div>Digests are synthesized using live OpenAlex & Crossref metadata</div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
