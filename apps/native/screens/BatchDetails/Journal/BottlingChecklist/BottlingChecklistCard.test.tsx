import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import type { ChecklistItem } from '@/utils/bottlingChecklist';
import { BottlingChecklistCard } from './BottlingChecklistCard';

const items: ChecklistItem[] = [
  { id: 'gravity-stable', title: 'Gravity is stable', status: 'warning', detail: 'Gravity dropped from 1.010 to 1.004 over 4 days.' },
  { id: 'stabilized-before-sweetening', title: 'Stabilized before backsweetening', status: 'ok', detail: 'No backsweetening logged.' },
];

function renderCard(props: Partial<React.ComponentProps<typeof BottlingChecklistCard>> = {}) {
  return render(
    <BottlingChecklistCard items={items} {...props} />,
  );
}

describe('BottlingChecklistCard', () => {
  it('starts collapsed with a warning summary and expands on press', () => {
    renderCard();
    expect(screen.getByText('Before you bottle')).toBeTruthy();
    expect(screen.getByText('1 thing to check')).toBeTruthy();
    expect(screen.queryByText('Gravity is stable')).toBeNull();

    fireEvent.press(screen.getByText('Before you bottle'));
    expect(screen.getByText('Gravity is stable')).toBeTruthy();
    expect(screen.getByText(/dropped from 1.010 to 1.004/)).toBeTruthy();
    expect(screen.getByText('Stabilized before backsweetening')).toBeTruthy();
  });

  it('can start expanded', () => {
    renderCard({ defaultExpanded: true });
    expect(screen.getByText('Gravity is stable')).toBeTruthy();
  });

  it('says nothing is flagged only when every check is ok', () => {
    renderCard({ items: [items[1]] });
    expect(screen.getByText('Nothing flagged')).toBeTruthy();
  });

  it('calls out unverified gravity instead of saying nothing is flagged', () => {
    renderCard({
      items: [
        { id: 'gravity-stable', title: 'Gravity is stable', status: 'unknown', detail: 'Not enough readings to tell.' },
        items[1],
      ],
    });
    expect(screen.getByText('Gravity not yet verified')).toBeTruthy();
    expect(screen.queryByText('Nothing flagged')).toBeNull();
  });
});
