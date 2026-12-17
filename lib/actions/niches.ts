"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { kvGet, kvSet } from "@/lib/crm/kv";
import { NICHES, type NicheConfig } from "@/lib/niches";

const KEY = "niche_config";

export async function getNicheConfig(): Promise<NicheConfig> {
  try {
    return (await kvGet<NicheConfig>(KEY)) ?? {};
  } catch {
    // The public site must never break because of this.
    return {};
  }
}

export async function saveNicheConfig(config: NicheConfig): Promise<{ error?: string }> {
  try {
    if (!(await auth())) throw new Error("Not authorized");
    const valid = new Set(NICHES.map((n) => n.slug));
    const assign: Record<string, string[]> = {};
    for (const [slug, list] of Object.entries(config.assign ?? {})) {
      assign[slug] = [...new Set(list.filter((n) => valid.has(n)))];
    }
    const niches: NonNullable<NicheConfig["niches"]> = {};
    for (const [slug, n] of Object.entries(config.niches ?? {})) {
      if (!valid.has(slug)) continue;
      niches[slug] = {
        label: n.label?.trim() || undefined,
        blurb: n.blurb?.trim(),
        hidden: !!n.hidden,
      };
    }
    await kvSet(KEY, { assign, niches });
    revalidatePath("/");
    revalidatePath("/admin/niches");
    return {};
  } catch (err) {
    return { error: (err as Error).message };
  }
}
