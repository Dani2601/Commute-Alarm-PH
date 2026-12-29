import { vars } from 'nativewind';
import { usePreview } from '../store';
export const font = {
  regular: 'Poppins-Regular',
  medium: 'Poppins-Medium',
  semi: 'Poppins-SemiBold',
  bold: 'Poppins-Bold',
};
export const blue = '#125DFA';
const light = {
  bg: '#F2F5FA',
  card: '#FFFFFF',
  ink: '#101828',
  muted: '#667085',
  accent: blue,
  tint: '#EAF1FF',
  line: '#E7EBF2',
};
export const dark = {
  bg: '#0B1424',
  card: '#162338',
  ink: '#FAFCFF',
  muted: '#BAC6D9',
  accent: '#91B8FF',
  tint: '#233C65',
  line: '#2D405C',
};
export const useColors = () => (usePreview(s => s.dark) ? dark : light);

const lightVariables = vars({ ...light, primary: blue });
export const darkVariables = vars({ ...dark, primary: blue });
export const useThemeVariables = () =>
  usePreview(s => s.dark) ? darkVariables : lightVariables;
