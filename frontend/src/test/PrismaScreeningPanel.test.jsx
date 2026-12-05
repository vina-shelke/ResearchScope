import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PrismaScreeningPanel from '../components/workspace/PrismaScreeningPanel';

describe('PrismaScreeningPanel', () => {
  const samplePapers = [
    {
      id: 'sp_1',
      paperId: 'p1',
      screeningStatus: 'INCLUDED',
      paper: { title: 'Included Deep Learning Study', publicationYear: 2024, venue: 'NeurIPS' }
    },
    {
      id: 'sp_2',
      paperId: 'p2',
      screeningStatus: 'EXCLUDED',
      exclusionReason: 'Out of Scope',
      paper: { title: 'Excluded Survey Study', publicationYear: 2022, venue: 'Workshop' }
    },
    {
      id: 'sp_3',
      paperId: 'p3',
      screeningStatus: 'UNSCREENED',
      paper: { title: 'Pending Transformer Paper', publicationYear: 2025, venue: 'ICLR' }
    }
  ];

  it('renders accurate PRISMA 2020 counts and filters queue cleanly', () => {
    const onUpdateScreening = vi.fn();
    render(
      <PrismaScreeningPanel
        papers={samplePapers}
        onUpdateScreening={onUpdateScreening}
        onSelectPaper={vi.fn()}
      />
    );

    expect(screen.getByText('PRISMA 2020 Systematic Review Screening')).toBeInTheDocument();
    expect(screen.getByText('All (3)')).toBeInTheDocument();
    expect(screen.getByText('Included (1)')).toBeInTheDocument();
    expect(screen.getByText('Excluded (1)')).toBeInTheDocument();
    expect(screen.getByText('Unscreened (1)')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Unscreened (1)'));
    expect(screen.getByText('Pending Transformer Paper')).toBeInTheDocument();
    expect(screen.queryByText('Included Deep Learning Study')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Include$/i }));
    expect(onUpdateScreening).toHaveBeenCalledWith('p3', {
      screeningStatus: 'INCLUDED',
      exclusionReason: ''
    });
  });
});
