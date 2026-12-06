import type { Tier } from "./guide";
import type { LogoData } from "./icons";

/** Serializable rows passed from the server page to the client library. */
export type LibraryItem =
  | {
      kind: "guide";
      /** Written by the research agent, not reviewed by a person. */
      generated: boolean;
      slug: string;
      name: string;
      category: string;
      verdict: string;
      tier: Tier;
      active: string;
      wait: string;
      waitSort: number;
      managed: "available" | "not-available" | "unknown";
      logo: LogoData;
      lastVerified: string;
      stepCount: number;
    }
  | {
      kind: "stub";
      name: string;
      toolkit: string;
      website: string;
      category: string;
      managed: "available" | "not-available";
      logo: LogoData;
    };
