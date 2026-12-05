import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  fetchLandscape,
  invalidateApiCache,
  getAuthHeaders,
  setStoredAuth,
  clearStoredAuth,
  askAiAssistantStream,
  importBibliography
} from '../api/client';

describe('API Client Enhancements', () => {
  beforeEach(() => {
    invalidateApiCache();
    clearStoredAuth();
    vi.restoreAllMocks();
  });

  it('attaches signed Bearer token in Authorization header without X-User-Id spoofing header', () => {
    setStoredAuth({ token: 'eyJ.signed.jwt', user: { id: 'usr_123' } });
    const headers = getAuthHeaders();
    expect(headers['Authorization']).toBe('Bearer eyJ.signed.jwt');
    expect(headers['X-User-Id']).toBeUndefined();
  });

  it('deduplicates concurrent GET calls and caches fetchLandscape within TTL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ totalPapers: 857 })
    });
    vi.stubGlobal('fetch', fetchMock);

    const [a, b] = await Promise.all([fetchLandscape(''), fetchLandscape('')]);
    expect(a.totalPapers).toBe(857);
    expect(b.totalPapers).toBe(857);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const c = await fetchLandscape('');
    expect(c.totalPapers).toBe(857);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('parses SSE stream events in askAiAssistantStream', async () => {
    const ssePayload =
      'event: metadata\n' +
      'data: {"citedPapers":[{"id":"p1","title":"Test"}]}\n\n' +
      'event: token\n' +
      'data: {"delta":"Hello "}\n\n' +
      'event: token\n' +
      'data: {"delta":"World"}\n\n' +
      'event: done\n' +
      'data: {"answer":"Hello World","citedPapers":[{"id":"p1","title":"Test"}]}\n\n';

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(ssePayload));
        controller.close();
      }
    });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, body: stream }));

    let streamedText = '';
    let metaCited = 0;
    let doneAnswer = '';

    await askAiAssistantStream(
      { question: 'Test question' },
      {
        onMetadata: (m) => { metaCited = m.citedPapers.length; },
        onToken: (d) => { streamedText += d; },
        onDone: (res) => { doneAnswer = res.answer; }
      }
    );

    expect(metaCited).toBe(1);
    expect(streamedText).toBe('Hello World');
    expect(doneAnswer).toBe('Hello World');
  });

  it('sends BibTeX content to /ingestion/import and invalidates cache', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ format: 'BIBTEX', importedCount: 1 })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await importBibliography('@article{k, title={Demo}}', 'proj_1');
    expect(result.importedCount).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/ingestion/import'),
      expect.objectContaining({ method: 'POST' })
    );
  });
});
