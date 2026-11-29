import { auth, toNextJsHandler } from '@fisherytrade/auth';

export const { GET, POST } = toNextJsHandler(auth);
