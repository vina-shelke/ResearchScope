import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BibImportModal from '../components/workspace/BibImportModal';
import { ToastProvider } from '../components/Toast';
import * as client from '../api/client';

describe('BibImportModal', () => {
  it('submits pasted BibTeX and triggers onImported callback', async () => {
    const importSpy = vi.spyOn(client, 'importBibliography').mockResolvedValue({
      format: 'BIBTEX',
      importedCount: 2
    });
    const onImported = vi.fn();
    const onClose = vi.fn();

    render(
      <ToastProvider>
        <BibImportModal
          isOpen={true}
          onClose={onClose}
          projects={[{ id: 'proj_1', title: 'AI Safety Review' }]}
          onImported={onImported}
        />
      </ToastProvider>
    );

    const textarea = screen.getByPlaceholderText(/vaswani2017attention/i);
    fireEvent.change(textarea, {
      target: { value: '@article{a1, title={Prompt Injection Defenses}, year={2025}}' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Import & Deduplicate/i }));

    await waitFor(() => {
      expect(importSpy).toHaveBeenCalledWith(
        '@article{a1, title={Prompt Injection Defenses}, year={2025}}',
        'proj_1'
      );
      expect(onImported).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
    });
  });
});
