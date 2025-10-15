export type ThemeMode = 'dark' | 'light';

export type Theme = {
  mode: ThemeMode;
  colors: {
    background: string;
    surface: string;
    text: string;
    accent: string;
    success: string;
    error: string;
    muted: string;
    border: string;
    subtleSurface: string;
  };
  font: {
    family: {
      regular: string;
      medium: string;
      semiBold: string;
      bold: string;
    };
    size: {
      small: number;
      medium: number;
      large: number;
    };
  };
  shape: {
    radius: {
      small: number;
      medium: number;
      large: number;
      xLarge: number;
    };
  };
  shadow: {
    neumorphic: {
      light: string;
      dark: string;
      offset: {
        x: number;
        y: number;
      };
      blurRadius: number;
      spreadRadius: number;
    };
  };
  motion: {
    duration: {
      instant: number;
      standard: number;
      leisurely: number;
    };
    easing: {
      in: string;
      out: string;
      inOut: string;
    };
  };
};

const base = {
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
      xLarge: 18,
    },
  },
  shadow: {
    neumorphic: {
      light: 'rgba(255, 255, 255, 0.12)',
      dark: 'rgba(0, 0, 0, 0.52)',
      offset: {
        x: 6,
        y: 6,
      },
      blurRadius: 18,
      spreadRadius: -6,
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

export const themes: Record<ThemeMode, Theme> = {
  dark: {
    mode: 'dark',
    colors: {
      background: '#050505',
      surface: '#101012',
      subtleSurface: 'rgba(255,255,255,0.06)',
      border: 'rgba(255,255,255,0.12)',
      text: '#FFFFFF',
      accent: '#9E9E9E',
      success: '#56E5A4',
      error: '#E73F27',
      muted: 'rgba(255,255,255,0.6)',
    },
    ...base,
  },
  light: {
    mode: 'light',
    colors: {
      background: '#F6F6FA',
      surface: '#FFFFFF',
      subtleSurface: 'rgba(12,12,16,0.06)',
      border: 'rgba(12,12,16,0.12)',
      text: '#101018',
      accent: '#60606A',
      success: '#2ECC8F',
      error: '#D63C2F',
      muted: 'rgba(16,16,24,0.6)',
    },
    ...base,
  },
};

export const getTheme = (mode: ThemeMode): Theme => themes[mode];

export const theme = themes.dark;
