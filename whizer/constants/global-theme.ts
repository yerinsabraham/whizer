export const theme = {
  colors: {
    background: '#0B0B0B',
    surface: '#1C1C1C',
    text: '#FFFFFF',
    accent: '#9E9E9E',
    success: '#56E5A4',
    error: '#E73F27',
  },
  font: {
    family: {
      regular: 'SpaceGrotesk-Regular',
      medium: 'SpaceGrotesk-Medium',
      semiBold: 'SpaceGrotesk-SemiBold',
      bold: 'SpaceGrotesk-Bold',
    },
    size: {
      small: 12,
      medium: 16,
      large: 20,
    },
  },
  shape: {
    radius: {
      small: 8,
      medium: 10,
      large: 12,
    },
  },
  shadow: {
    neumorphic: {
      light: 'rgba(255, 255, 255, 0.08)',
      dark: 'rgba(0, 0, 0, 0.6)',
      offset: {
        x: 6,
        y: 6,
      },
      blurRadius: 12,
      spreadRadius: -4,
    },
  },
  motion: {
    duration: {
      instant: 150,
      standard: 280,
      leisurely: 450,
    },
    easing: {
      in: 'cubic-bezier(0.4, 0, 1, 1)',
      out: 'cubic-bezier(0, 0, 0.2, 1)',
      inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },
  },
} as const;

export type Theme = typeof theme;
