import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import type { OrderMessage } from '@/types/domain';

const PAGE_SIZE = 200;

export function useOrderMessages(orderId: string | undefined) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['orderMessages', orderId],
    enabled: !!orderId,
    queryFn: async () => {
      if (!orderId) return [];
      const { data, error } = await supabase
        .from('order_messages')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true })
        .limit(PAGE_SIZE);
      if (error) throw error;
      return (data ?? []) as OrderMessage[];
    },
  });

  useEffect(() => {
    if (!orderId) return;
    const ch = supabase
      .channel(`order_messages:${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'order_messages',
          filter: `order_id=eq.${orderId}`,
        },
        (payload) => {
          const next = payload.new as OrderMessage;
          qc.setQueryData<OrderMessage[]>(['orderMessages', orderId], (prev) => {
            const list = prev ?? [];
            if (list.some((m) => m.id === next.id)) return list;
            return [...list, next];
          });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [orderId, qc]);

  return query;
}

export function useSendMessage(orderId: string | undefined) {
  return useMutation({
    mutationFn: async (body: string) => {
      if (!orderId) throw new Error('missing orderId');
      const trimmed = body.trim();
      if (trimmed.length === 0) throw new Error('empty');
      if (trimmed.length > 1000) throw new Error('too_long');
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error('not_authenticated');
      const table = supabase.from('order_messages') as unknown as {
        insert: (values: { order_id: string; sender_id: string; body: string }) => {
          select: (columns: string) => {
            single: () => Promise<{ data: unknown; error: Error | null }>;
          };
        };
      };
      const { data, error } = await table
        .insert({ order_id: orderId, sender_id: userId, body: trimmed })
        .select('*')
        .single();
      if (error) throw error;
      return data as OrderMessage;
    },
  });
}
