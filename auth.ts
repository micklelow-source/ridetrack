import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

// Auth.js will not trust the incoming Host header unless it recognises the
// platform it is running on — it auto-trusts on Vercel (VERCEL=1) and a few
// others, and refuses everywhere else. A production build served anywhere it
// does not recognise (`npm start`, Docker, a VPS) therefore fails every
// sign-in with `UntrustedHost` and a 500, before Google is ever contacted.
//
// Only ever widen that, never narrow it: when this is undefined Auth.js keeps
// its own platform detection, so Vercel still works with nothing set.
const trustHost =
  process.env.AUTH_TRUST_HOST === "true" || process.env.NODE_ENV === "development"
    ? true
    : undefined;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...(trustHost ? { trustHost: true } : {}),
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  pages: {
    signIn: "/login",
    // Without this, Auth.js sends failures to its own unstyled /api/auth/error
    // page, so the sign-in screen never learns anything went wrong. Pointing it
    // at /login is what turns a failure into /login?error=<code>.
    error: "/login",
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        session.user.username = user.username ?? null;
      }
      return session;
    },
  },
});
