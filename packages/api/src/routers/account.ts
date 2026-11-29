import { z } from 'zod';
import { router, protectedProcedure } from '../trpc.js';

const companyInput = z.object({
  name: z.string().trim().min(2, 'Nama perusahaan minimal 2 karakter').max(160),
  country: z
    .string()
    .trim()
    .min(2, 'Gunakan kode negara yang valid')
    .max(10)
    .transform((v) => v.toUpperCase()),
  businessType: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(500).optional(),
});

export const accountRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.user.findUnique({
      where: { id: ctx.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        company: true,
      },
    });
  }),

  // Membuat perusahaan baru untuk pengguna, atau memperbarui perusahaan yang sudah terhubung.
  saveCompany: protectedProcedure.input(companyInput).mutation(async ({ ctx, input }) => {
    const user = await ctx.db.user.findUnique({
      where: { id: ctx.user.id },
      select: { companyId: true },
    });

    const data = {
      name: input.name,
      country: input.country,
      businessType: input.businessType || null,
      phone: input.phone || null,
      address: input.address || null,
    };

    if (user?.companyId) {
      return await ctx.db.company.update({
        where: { id: user.companyId },
        data,
      });
    }

    return await ctx.db.$transaction(async (tx) => {
      const company = await tx.company.create({ data });
      await tx.user.update({
        where: { id: ctx.user.id },
        data: { companyId: company.id },
      });
      return company;
    });
  }),
});
