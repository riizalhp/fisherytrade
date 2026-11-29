import { z } from 'zod';
import { router, publicProcedure, adminProcedure } from '../trpc.js';
import { TRPCError } from '@trpc/server';

export const buyerRouter = router({
  list: publicProcedure
    .input(
      z
        .object({
          search: z.string().optional(),
          country: z.string().optional(),
          businessType: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};

      if (input?.country && input.country !== 'ALL') {
        where.country = input.country;
      }

      if (input?.businessType && input.businessType !== 'ALL') {
        where.businessType = { contains: input.businessType, mode: 'insensitive' };
      }

      if (input?.search?.trim()) {
        const q = input.search.trim();
        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { country: { contains: q, mode: 'insensitive' } },
          { businessType: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q, mode: 'insensitive' } },
          { address: { contains: q, mode: 'insensitive' } },
          {
            users: {
              some: {
                OR: [
                  { name: { contains: q, mode: 'insensitive' } },
                  { email: { contains: q, mode: 'insensitive' } },
                ],
              },
            },
          },
        ];
      }

      return await ctx.db.company.findMany({
        where,
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              orders: {
                select: {
                  id: true,
                  orderNumber: true,
                  totalAmount: true,
                  status: true,
                  createdAt: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }),

  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const company = await ctx.db.company.findUnique({
        where: { id: input.id },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              orders: {
                select: {
                  id: true,
                  orderNumber: true,
                  totalAmount: true,
                  status: true,
                  createdAt: true,
                },
              },
            },
          },
        },
      });

      if (!company) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Data perusahaan buyer tidak ditemukan.',
        });
      }

      return company;
    }),

  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(2, 'Nama perusahaan minimal 2 karakter'),
        country: z.string().min(2, 'Kode negara minimal 2 karakter').default('ID'),
        businessType: z.string().optional(),
        address: z.string().optional(),
        phone: z.string().optional(),
        contactName: z.string().optional(),
        contactEmail: z.string().email('Format email perwakilan tidak valid').optional().or(z.literal('')),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(
        async (tx) => {
          const company = await tx.company.create({
            data: {
              name: input.name.trim(),
              country: input.country.toUpperCase().trim(),
              businessType: input.businessType?.trim() || null,
              address: input.address?.trim() || null,
              phone: input.phone?.trim() || null,
            },
          });

          if (input.contactEmail && input.contactEmail.trim()) {
            const email = input.contactEmail.toLowerCase().trim();
            const existingUser = await tx.user.findUnique({
              where: { email },
            });

            if (existingUser) {
              await tx.user.update({
                where: { id: existingUser.id },
                data: {
                  companyId: company.id,
                  name: input.contactName?.trim() || existingUser.name,
                },
              });
            } else {
              await tx.user.create({
                data: {
                  email,
                  name: input.contactName?.trim() || null,
                  role: 'BUYER',
                  companyId: company.id,
                },
              });
            }
          }

          return await tx.company.findUnique({
            where: { id: company.id },
            include: {
              users: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  role: true,
                  orders: {
                    select: {
                      id: true,
                      orderNumber: true,
                      totalAmount: true,
                      status: true,
                    },
                  },
                },
              },
            },
          });
        },
        {
          maxWait: 10000,
          timeout: 20000,
        }
      );
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          name: z.string().min(2, 'Nama perusahaan minimal 2 karakter').optional(),
          country: z.string().min(2).optional(),
          businessType: z.string().optional(),
          address: z.string().optional(),
          phone: z.string().optional(),
          contactName: z.string().optional(),
          contactEmail: z.string().email('Format email tidak valid').optional().or(z.literal('')),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(async (tx) => {
        const company = await tx.company.findUnique({
          where: { id: input.id },
          include: { users: true },
        });

        if (!company) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Perusahaan buyer tidak ditemukan.',
          });
        }

        await tx.company.update({
          where: { id: input.id },
          data: {
            name: input.data.name !== undefined ? input.data.name.trim() : undefined,
            country: input.data.country !== undefined ? input.data.country.toUpperCase().trim() : undefined,
            businessType: input.data.businessType !== undefined ? input.data.businessType.trim() : undefined,
            address: input.data.address !== undefined ? input.data.address.trim() : undefined,
            phone: input.data.phone !== undefined ? input.data.phone.trim() : undefined,
          },
        });

        // Update or assign representative user
        if (input.data.contactEmail !== undefined) {
          const email = input.data.contactEmail.toLowerCase().trim();
          if (email) {
            const existingUser = await tx.user.findUnique({ where: { email } });
            if (existingUser) {
              await tx.user.update({
                where: { id: existingUser.id },
                data: {
                  companyId: company.id,
                  name: input.data.contactName !== undefined ? input.data.contactName.trim() : existingUser.name,
                },
              });
            } else {
              // Check if company already had a primary user
              const firstRep = company.users[0];
              if (firstRep) {
                await tx.user.update({
                  where: { id: firstRep.id },
                  data: {
                    email,
                    name: input.data.contactName !== undefined ? input.data.contactName.trim() : firstRep.name,
                  },
                });
              } else {
                await tx.user.create({
                  data: {
                    email,
                    name: input.data.contactName?.trim() || null,
                    role: 'BUYER',
                    companyId: company.id,
                  },
                });
              }
            }
          }
        } else if (input.data.contactName !== undefined && company.users[0]) {
          await tx.user.update({
            where: { id: company.users[0].id },
            data: { name: input.data.contactName.trim() },
          });
        }

        return await tx.company.findUnique({
          where: { id: input.id },
          include: {
            users: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                orders: {
                  select: {
                    id: true,
                    orderNumber: true,
                    totalAmount: true,
                    status: true,
                  },
                },
              },
            },
          },
        });
      }, {
        maxWait: 10000,
        timeout: 20000,
      });
    }),

  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.$transaction(
        async (tx) => {
          const company = await tx.company.findUnique({
            where: { id: input.id },
            select: { id: true },
          });

          if (!company) {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: 'Perusahaan buyer tidak ditemukan.',
            });
          }

          // Unlink users from this company
          await tx.user.updateMany({
            where: { companyId: input.id },
            data: { companyId: null },
          });

          // Delete the company
          await tx.company.delete({
            where: { id: input.id },
          });

          return { success: true, id: input.id };
        },
        {
          maxWait: 10000,
          timeout: 20000,
        }
      );
    }),
});
