import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter, createTRPCContext } from '@fisherytrade/api';
import { getAdminSession } from '@/lib/admin-auth';

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: async () => {
      const session = await getAdminSession();
      return createTRPCContext({
        req,
        session: null,
        user: session
          ? {
              id: session.userId,
              email: session.email,
              name: session.name,
              role: 'ADMIN',
              emailVerified: true,
              image: session.picture,
              createdAt: new Date(),
              updatedAt: new Date(),
            }
          : null,
      });
    },
  });

export { handler as GET, handler as POST };
