import { act, render } from '@testing-library/react';
import { MemoryRouter, useNavigate, type NavigateFunction } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useScrollToTopOnNavigate } from './useScrollToTopOnNavigate';

let navigate!: NavigateFunction;

function Probe() {
  useScrollToTopOnNavigate();
  navigate = useNavigate();
  return null;
}

describe('useScrollToTopOnNavigate', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  });

  function setup() {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Probe />
      </MemoryRouter>,
    );
    vi.mocked(window.scrollTo).mockClear();
  }

  it('scrolls to the top when a link opens a new page', () => {
    setup();
    act(() => navigate('/tools/abv-calculator'));
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('leaves Back and #fragment links alone', () => {
    setup();
    act(() => navigate('/tools'));
    vi.mocked(window.scrollTo).mockClear();
    act(() => navigate(-1));
    act(() => navigate('/tools#calculators'));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls to the top when a link leaves a fragment for the same page', () => {
    setup();
    act(() => navigate('/#features'));
    expect(window.scrollTo).not.toHaveBeenCalled();
    act(() => navigate('/'));
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
