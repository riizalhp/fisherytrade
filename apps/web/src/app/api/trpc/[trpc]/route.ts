import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter, createTRPCContext } from '@fisherytrade/api';
import { auth } from '@fisherytrade/auth';

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: async () => {
      const session = await auth.api.getSession({ headers: req.headers }).catch(() => null);
      return createTRPCContext({
        req,
        session,
        user: session?.user ?? null,
      });
    },
  });

export { handler as GET, handler as POST };
