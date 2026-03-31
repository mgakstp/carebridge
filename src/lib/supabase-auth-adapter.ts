import type { Adapter, AdapterUser, AdapterAccount, AdapterSession, VerificationToken } from 'next-auth/adapters';
import { supabase } from './supabase';

function toUser(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    name: (row.name as string) ?? null,
    email: (row.email as string) ?? null,
    emailVerified: row.emailVerified ? new Date(row.emailVerified as string) : null,
    image: (row.image as string) ?? null,
  };
}

export function SupabaseAuthAdapter(): Adapter {
  return {
    async createUser(user: Omit<AdapterUser, 'id'>) {
      const { data, error } = await supabase
        .from('users')
        .insert({
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified?.toISOString() ?? null,
          image: user.image,
        })
        .select()
        .single();
      if (error) throw error;
      return toUser(data);
    },

    async getUser(id: string) {
      const { data } = await supabase.from('users').select('*').eq('id', id).single();
      return data ? toUser(data) : null;
    },

    async getUserByEmail(email: string) {
      const { data } = await supabase.from('users').select('*').eq('email', email).single();
      return data ? toUser(data) : null;
    },

    async getUserByAccount({ providerAccountId, provider }: Pick<AdapterAccount, 'provider' | 'providerAccountId'>) {
      const { data: account } = await supabase
        .from('Account')
        .select('userId')
        .eq('provider', provider)
        .eq('providerAccountId', providerAccountId)
        .single();
      if (!account) return null;

      const { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('id', account.userId)
        .single();
      return user ? toUser(user) : null;
    },

    async updateUser(user: Partial<AdapterUser> & { id: string }) {
      const { data, error } = await supabase
        .from('users')
        .update({
          name: user.name,
          email: user.email,
          image: user.image,
          emailVerified: user.emailVerified instanceof Date ? user.emailVerified.toISOString() : null,
        })
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      return toUser(data);
    },

    async deleteUser(userId: string) {
      await supabase.from('users').delete().eq('id', userId);
    },

    async linkAccount(account: AdapterAccount) {
      await supabase.from('Account').insert({
        userId: account.userId,
        type: account.type,
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        refresh_token: account.refresh_token ?? null,
        access_token: account.access_token ?? null,
        expires_at: account.expires_at ?? null,
        token_type: account.token_type ?? null,
        scope: account.scope ?? null,
        id_token: account.id_token ?? null,
        session_state: account.session_state ?? null,
      });
    },

    async unlinkAccount({ providerAccountId, provider }: Pick<AdapterAccount, 'provider' | 'providerAccountId'>) {
      await supabase
        .from('Account')
        .delete()
        .eq('provider', provider)
        .eq('providerAccountId', providerAccountId);
    },

    async createSession({ sessionToken, userId, expires }: AdapterSession) {
      await supabase
        .from('Session')
        .insert({ sessionToken, userId, expires: expires.toISOString() });
      return { sessionToken, userId, expires };
    },

    async getSessionAndUser(sessionToken: string) {
      const { data: session } = await supabase
        .from('Session')
        .select('*')
        .eq('sessionToken', sessionToken)
        .single();
      if (!session) return null;

      const { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.userId)
        .single();
      if (!user) return null;

      return {
        session: {
          sessionToken: session.sessionToken as string,
          userId: session.userId as string,
          expires: new Date(session.expires as string),
        },
        user: toUser(user),
      };
    },

    async updateSession({ sessionToken, expires, userId }: Partial<AdapterSession> & { sessionToken: string }) {
      const { data } = await supabase
        .from('Session')
        .update({
          expires: expires?.toISOString(),
          userId,
        })
        .eq('sessionToken', sessionToken)
        .select()
        .single();
      if (!data) return null;
      return {
        sessionToken: data.sessionToken as string,
        userId: data.userId as string,
        expires: new Date(data.expires as string),
      };
    },

    async deleteSession(sessionToken: string) {
      await supabase.from('Session').delete().eq('sessionToken', sessionToken);
    },

    async createVerificationToken({ identifier, expires, token }: VerificationToken) {
      await supabase.from('VerificationToken').insert({
        identifier,
        token,
        expires: expires.toISOString(),
      });
      return { identifier, expires, token };
    },

    async useVerificationToken({ identifier, token }: { identifier: string; token: string }) {
      const { data } = await supabase
        .from('VerificationToken')
        .delete()
        .eq('identifier', identifier)
        .eq('token', token)
        .select()
        .single();
      if (!data) return null;
      return {
        identifier: data.identifier as string,
        token: data.token as string,
        expires: new Date(data.expires as string),
      };
    },
  };
}
