import { ReactNode } from 'react';
import { useTheme } from 'src/constants/theme';

type Props = { children: ReactNode };

export function ThemeProvider({ children }: Props) {
  const { theme } = useTheme();

  // Plus tard : on wrappera avec un context pour partager le theme partout
  return <>{children}</>; // Pour l'instant vide – on étendra
}