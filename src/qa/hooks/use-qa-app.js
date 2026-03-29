import { useQaAppContext } from '@/qa/providers/qa-app-provider';

export function useQaApp() {
  return useQaAppContext();
}
