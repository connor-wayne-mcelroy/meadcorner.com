import { render } from '@testing-library/react-native';
import React, { useContext } from 'react';
import { Alert, Platform } from 'react-native';
import { ErrorContext } from '@/contexts/ErrorContext';
import { ErrorProvider } from './ErrorProvider';

// axios's fetch adapter probes web streams at import, which the jest-expo
// environment rejects. Only isAxiosError is used.
jest.mock('axios', () => ({ __esModule: true, isAxiosError: () => false }));

function captureHandler() {
  let handler: (error: unknown) => void = () => {};
  function Capture() {
    handler = useContext(ErrorContext);
    return null;
  }
  render(
    <ErrorProvider>
      <Capture />
    </ErrorProvider>
  );
  return handler;
}

describe('ErrorProvider', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    jest.restoreAllMocks();
  });

  it('shows a native alert on iOS and Android', () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    captureHandler()(new Error('Failed to export batch: 404'));
    expect(alert).toHaveBeenCalledWith('Error', 'Failed to export batch: 404');
  });

  it("uses the browser's dialog on the web, where Alert.alert does nothing", () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const g = globalThis as unknown as { window: { alert?: (message: string) => void } };
    const originalAlert = g.window.alert;
    const browserAlert = jest.fn();
    g.window.alert = browserAlert;
    const nativeAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    try {
      captureHandler()(
        new Error('Failed to export your data: the download was interrupted. Please try again.')
      );
      expect(browserAlert).toHaveBeenCalledWith(
        'Failed to export your data: the download was interrupted. Please try again.'
      );
      expect(nativeAlert).not.toHaveBeenCalled();
    } finally {
      g.window.alert = originalAlert;
    }
  });
});
