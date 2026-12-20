import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SetupCard } from './SetupCard';

let mockUrls: Record<string, string> = {};

jest.mock('@/hooks/hydrometers/useHydrometers', () => ({
  useHydrometerSetup: () => ({
    data: { urls: mockUrls, lastRejectionAt: null, lastRejectionReason: null },
    isPending: false,
    error: null,
  }),
  useRotateIngestToken: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

beforeEach(() => {
  mockUrls = {
    rapt: 'https://api.example.com/hooks/rapt/tok',
    tilt: 'https://api.example.com/hooks/tilt/tok',
    custom: 'https://api.example.com/hooks/custom/tok',
  };
});

function renderCard() {
  return render(
    <SetupCard />,
  );
}

describe('SetupCard', () => {
  it('starts with the RAPT URL and steps', () => {
    renderCard();
    expect(screen.getByText('https://api.example.com/hooks/rapt/tok')).toBeTruthy();
    expect(screen.getByText(/Send a test/)).toBeTruthy();
    expect(screen.queryByText('https://api.example.com/hooks/tilt/tok')).toBeNull();
  });

  it('switches to the Tilt URL and Tilt app steps', () => {
    renderCard();
    fireEvent.press(screen.getByText('Tilt'));
    expect(screen.getByText('https://api.example.com/hooks/tilt/tok')).toBeTruthy();
    expect(screen.getByText(/Use default cloud URL/)).toBeTruthy();
    expect(screen.queryByText('https://api.example.com/hooks/rapt/tok')).toBeNull();
  });

  it('tells users of the old RAPT portal what to do', () => {
    renderCard();
    expect(screen.getByText('Moving from the old RAPT portal?')).toBeTruthy();
  });

  it('switches to the custom stream URL with iSpindel, GravityMon and JSON instructions', () => {
    renderCard();
    fireEvent.press(screen.getByText('iSpindel & more'));
    expect(screen.getByText('https://api.example.com/hooks/custom/tok')).toBeTruthy();
    expect(screen.getByText('iSpindel:')).toBeTruthy();
    expect(screen.getByText(/set its gravity formula to one that gives SG/)).toBeTruthy();
    expect(screen.getByText('GravityMon:')).toBeTruthy();
    expect(screen.getByText(/"gravity_unit": "G"/)).toBeTruthy();
  });

  it('splits the custom URL into iSpindel’s HTTPS Post fields', () => {
    renderCard();
    fireEvent.press(screen.getByText('iSpindel & more'));
    expect(screen.getByText('https://api.example.com')).toBeTruthy();
    expect(screen.getByText('/hooks/custom/tok')).toBeTruthy();
  });

  it('hides the custom option when the API has no custom URL yet', () => {
    delete mockUrls.custom;
    renderCard();
    expect(screen.queryByText('iSpindel & more')).toBeNull();
  });
});
