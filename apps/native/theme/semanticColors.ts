export const lightSemanticColors = {
  surfaceMuted: '#EFF3F6',
  surfaceMutedStrong: '#DFE4E9',
  surfaceWarning: '#FFF3CD',
  surfaceWarningBorder: '#FFC107',
  surfaceWarningText: '#856404',
  surfaceInfo: '#E3F2FD',
  surfaceInfoBorder: '#BBDEFB',
  buttonDisabled: '#E5E5EA',
  buttonDisabledText: '#595960',
} as const;

export const darkSemanticColors = {
  surfaceMuted: '#191F24',
  surfaceMutedStrong: '#28313B',
  // Warm, low-luminance amber so the caution cue survives without the glare.
  surfaceWarning: '#3A3320',
  surfaceWarningBorder: '#FFC107',
  surfaceWarningText: '#FFE08A',
  surfaceInfo: '#12283A',
  surfaceInfoBorder: '#1E4A6B',
  buttonDisabled: '#3A3A3C',
  buttonDisabledText: '#C6C6CC',
} as const;
