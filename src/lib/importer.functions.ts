import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ImportOutcome } from "./importer/types";

export const importProductFromUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { url: string }) => ({ url: String(data.url ?? "").trim() }))
  .handler(async ({ data, context }): Promise<ImportOutcome> => {
    const { assertStaff, runImport } = await import("./importer/pipeline.server");
    await assertStaff(context.supabase, context.userId);
    return runImport(data.url, context.userId);
  });

export const saveImportedProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => data as Record<string, unknown>)
  .handler(async ({ data, context }) => {
    const { assertStaff, saveImported } = await import("./importer/pipeline.server");
    const { SavePayloadGuard } = await import("./importer/guard.server");
    await assertStaff(context.supabase, context.userId);
    return saveImported(SavePayloadGuard(data), context.userId);
  });

export const syncProductNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => ({ id: String(data.id) }))
  .handler(async ({ data, context }) => {
    const { assertStaff, syncOne } = await import("./importer/pipeline.server");
    await assertStaff(context.supabase, context.userId);
    return syncOne(data.id);
  });

export const listMarketplaceIntegrations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertStaff } = await import("./importer/pipeline.server");
    const { listIntegrations } = await import("./importer/providers/integrations.server");
    await assertStaff(context.supabase, context.userId);
    return listIntegrations();
  });

export const saveMarketplaceIntegration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => data as Record<string, unknown>)
  .handler(async ({ data, context }) => {
    const { assertStaff } = await import("./importer/pipeline.server");
    const { saveIntegration } = await import("./importer/providers/integrations.server");
    const { IntegrationPatchGuard } = await import("./importer/guard.server");
    await assertStaff(context.supabase, context.userId);
    return saveIntegration(IntegrationPatchGuard(data));
  });

export const testMarketplaceIntegration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { marketplace: string }) => ({ marketplace: String(data.marketplace) }))
  .handler(async ({ data, context }) => {
    const { assertStaff } = await import("./importer/pipeline.server");
    const { testIntegration } = await import("./importer/providers/integrations.server");
    await assertStaff(context.supabase, context.userId);
    return testIntegration(data.marketplace as never);
  });

export const runSyncQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { frequency?: string }) => ({ frequency: String(data.frequency ?? "manual") }))
  .handler(async ({ data, context }) => {
    const { assertStaff, runScheduledSync } = await import("./importer/pipeline.server");
    await assertStaff(context.supabase, context.userId);
    return runScheduledSync(data.frequency);
  });
