import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type Flavor = Tables<'flavors'>;

export function useFlavors() {
  return useQuery({
    queryKey: ['flavors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flavors')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data as Flavor[];
    },
    staleTime: 5 * 60 * 1000,
  });
}
