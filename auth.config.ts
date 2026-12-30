import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

const providers: NextAuthConfig["providers"] = [];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    })
  );
}

export const authConfig: NextAuthConfig = {
  providers,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "READER";
        token.isSuspended = Boolean(user.isSuspended);
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? token.sub ?? "";
        session.user.role = token.role ?? "READER";
        session.user.isSuspended = Boolean(token.isSuspended);
      }
      return session;
    },
    authorized({ auth, request }) {
      const pathname = request.nextUrl.pathname;
      const user = auth?.user;

      if (pathname.startsWith("/studio")) {
        if (!user) return false;
        return user.role === "EDITOR" || user.role === "ADMIN";
      }

      if (pathname.startsWith("/admin")) {
        if (!user) return false;
        return user.role === "ADMIN";
      }

      if (pathname.startsWith("/notifications")) {
        return Boolean(user);
      }

      return true;
    },
  },
};
