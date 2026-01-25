import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Create a chainable mock that returns itself for any method call
const createChainableMock = (): any => {
  const mock: any = {
    data: [],
    error: null,
    then: (resolve: any) => resolve({ data: [], error: null }),
  };

  return new Proxy(mock, {
    get: (target, prop) => {
      if (prop === 'then') return target.then;
      if (prop === 'data') return [];
      if (prop === 'error') return null;
      // Return a function that returns the proxy for chaining
      return () => createChainableMock();
    },
  });
};

// Create a mock client for dev mode when Supabase isn't configured
const createMockClient = () => ({
  from: () => createChainableMock(),
  auth: {
    getUser: () => Promise.resolve({ data: { user: null }, error: null }),
    getSession: () => Promise.resolve({ data: { session: null }, error: null }),
  },
  rpc: () => Promise.resolve({ data: null, error: null }),
});

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createMockClient() as unknown as SupabaseClient;
