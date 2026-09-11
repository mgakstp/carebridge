import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { SupabaseAuthAdapter } from './supabase-auth-adapter';
import { supabase } from './supabase';

export const authOptions: NextAuthOptions = {
  adapter: SupabaseAuthAdapter(),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      id: 'guest',
      name: 'Guest',
      credentials: {
        userId: { label: 'User ID', type: 'text' },
      },
      async authorize(credentials) {
        const targetUserId = credentials?.userId || '5b5424ce-c776-4c1d-b84a-199870263362';

        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('id', targetUserId)
          .single();

        if (user) {
          return {
            id: user.id,
            name: user.name ?? 'Guest User',
            email: user.email ?? 'guest@carebridge.com',
            image: user.image ?? null,
          };
        }

        return {
          id: targetUserId,
          name: 'Guest User',
          email: 'guest@carebridge.com',
        };

      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    maxAge: 24 * 60 * 60, // 24 hours
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) session.user.id = token.id as string;
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
};

