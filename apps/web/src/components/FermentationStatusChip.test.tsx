import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FermentationStatusChip } from './FermentationStatusChip';

describe('FermentationStatusChip', () => {
  it('shows the status and explains it on hover', async () => {
    render(
      <FermentationStatusChip
        status={{
          state: 'stalled',
          dropPerDay: null,
          daysWithoutDrop: 4,
          currentSg: 1.04,
          lastReadingAt: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
        }}
        fermentationCompleted={false}
      />,
    );

    const chip = screen.getByText('Stalled · no drop in 4 days');
    fireEvent.mouseOver(chip);
    expect(await screen.findByText(/A stall is yeast stopping before the sugar runs out/)).toBeTruthy();
  });

  it('takes keyboard focus and keeps the status as its accessible name', async () => {
    render(
      <FermentationStatusChip
        status={{
          state: 'fermenting',
          dropPerDay: 0.004,
          daysWithoutDrop: null,
          currentSg: 1.06,
          lastReadingAt: new Date().toISOString(),
        }}
        fermentationCompleted={false}
      />,
    );

    const chip = screen.getByText('Fermenting · −4.0 pts/day').closest('.MuiChip-root') as HTMLElement;
    expect(chip.tabIndex).toBe(0);
    // The explanation describes the chip; it must not replace its name.
    expect(chip.getAttribute('aria-label')).toBeNull();
    expect(chip.getAttribute('title')).toMatch(/so the yeast is working/);

    fireEvent.mouseOver(chip);
    const tooltip = await screen.findByRole('tooltip');
    expect(chip.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  it('renders nothing without a status on a batch still fermenting', () => {
    const { container } = render(<FermentationStatusChip status={undefined} fermentationCompleted={false} />);
    expect(container.textContent).toBe('');
  });
});
