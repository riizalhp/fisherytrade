import { router } from './trpc.js';
import { productRouter } from './routers/product.js';
import { warehouseRouter } from './routers/warehouse.js';
import { conversationRouter } from './routers/conversation.js';
import { orderRouter } from './routers/order.js';
import { invoiceRouter } from './routers/invoice.js';
import { accountRouter } from './routers/account.js';
import { buyerRouter } from './routers/buyer.js';
import { bannerRouter } from './routers/banner.js';
import { companyHeroRouter } from './routers/company-hero.js';
import { logRouter } from './routers/log.js';
import { productOptionRouter } from './routers/product-option.js';
import { landingPageRouter } from './routers/landing-page.js';

export const appRouter = router({
  account: accountRouter,
  product: productRouter,
  warehouse: warehouseRouter,
  conversation: conversationRouter,
  order: orderRouter,
  invoice: invoiceRouter,
  buyer: buyerRouter,
  banner: bannerRouter,
  companyHero: companyHeroRouter,
  landingPage: landingPageRouter,
  log: logRouter,
  productOption: productOptionRouter,
});

export type AppRouter = typeof appRouter;

