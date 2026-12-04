import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getPersonalNote, listUserHistory, recordUserHistory, savePersonalNote, updateUserTheme } from "./db";
import { z } from "zod";

const themePreferenceSchema = z.enum([
  "purple-light",
  "purple-dark",
  "sky-light",
  "sky-dark",
  "platinum-light",
  "platinum-dark",
]);

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    updateTheme: protectedProcedure
      .input(z.object({ theme: themePreferenceSchema }))
      .mutation(async ({ ctx, input }) => {
        await updateUserTheme(ctx.user.openId, input.theme);
        return { success: true, theme: input.theme } as const;
      }),
  }),

  personalNotes: router({
    get: protectedProcedure
      .input(z.object({ storageId: z.string().min(1).max(255) }))
      .query(({ ctx, input }) => getPersonalNote(ctx.user.openId, input.storageId)),
    save: protectedProcedure
      .input(z.object({ storageId: z.string().min(1).max(255), note: z.string().max(10000) }))
      .mutation(({ ctx, input }) => savePersonalNote(ctx.user.openId, input.storageId, input.note)),
  }),

  history: router({
    record: protectedProcedure
      .input(z.object({
        kind: z.enum(["reading", "search"]),
        contentId: z.string().min(1).max(255),
        query: z.string().max(255).optional(),
      }))
      .mutation(({ ctx, input }) => recordUserHistory(ctx.user.openId, input.kind, input.contentId, input.query)),
    list: protectedProcedure
      .input(z.object({ kind: z.enum(["reading", "search"]).optional() }).optional())
      .query(({ ctx, input }) => listUserHistory(ctx.user.openId, input?.kind)),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
