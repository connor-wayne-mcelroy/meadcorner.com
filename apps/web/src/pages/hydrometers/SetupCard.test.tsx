import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';

let urls: Record<string, string> = {};

vi.mock('./useHydrometers', () => ({
  useHydrometerSetup: () => ({
    data: { urls, lastRejectionAt: null, lastRejectionReason: null },
    isPending: false,
    error: null,
  }),
  useRotateIngestToken: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}));

import { SetupCard } from './SetupCard';

beforeEach(() => {
  urls = {
    rapt: 'https://api.example.com/hooks/rapt/tok',
    tilt: 'https://api.example.com/hooks/tilt/tok',
    custom: 'https://api.example.com/hooks/custom/tok',
  };
});

describe('SetupCard', () => {
  it('starts with the RAPT URL and steps', () => {
    render(<SetupCard />);
    expect(screen.getByDisplayValue('https://api.example.com/hooks/rapt/tok')).toBeTruthy();
    expect(screen.getByText('Send a test')).toBeTruthy();
    expect(screen.queryByDisplayValue('https://api.example.com/hooks/tilt/tok')).toBeNull();
  });

  it('tells users of the old RAPT portal what to do', () => {
    render(<SetupCard />);
    expect(screen.getByText('Moving from the old RAPT portal?')).toBeTruthy();
  });

  it('switches to the Tilt URL and Tilt app steps', () => {
    render(<SetupCard />);
    fireEvent.click(screen.getByRole('button', { name: 'Tilt' }));
    expect(screen.getByDisplayValue('https://api.example.com/hooks/tilt/tok')).toBeTruthy();
    expect(screen.getByText('Use default cloud URL')).toBeTruthy();
    expect(screen.queryByDisplayValue('https://api.example.com/hooks/rapt/tok')).toBeNull();
  });

  it('switches to the custom stream URL with iSpindel, GravityMon and JSON instructions', () => {
    render(<SetupCard />);
    fireEvent.click(screen.getByRole('button', { name: 'iSpindel & more' }));
    expect(screen.getByDisplayValue('https://api.example.com/hooks/custom/tok')).toBeTruthy();
    expect(screen.getByText('iSpindel:')).toBeTruthy();
    expect(screen.getByText(/set its gravity formula to one that gives SG/)).toBeTruthy();
    expect(screen.getByText('GravityMon:')).toBeTruthy();
    expect(screen.getByText(/"gravity_unit": "G"/)).toBeTruthy();
  });

  it('splits the custom URL into iSpindel’s HTTPS Post fields', () => {
    render(<SetupCard />);
    fireEvent.click(screen.getByRole('button', { name: 'iSpindel & more' }));
    expect(screen.getByDisplayValue('https://api.example.com')).toBeTruthy();
    expect(screen.getByDisplayValue('/hooks/custom/tok')).toBeTruthy();
  });

  it('hides the custom option when the API has no custom URL yet', () => {
    delete urls.custom;
    render(<SetupCard />);
    expect(screen.queryByRole('button', { name: 'iSpindel & more' })).toBeNull();
  });
});
