import type { Locale } from "./i18n";

export type QuestId = "browser-pow" | "lab-pow" | "stratum-pool" | "fleet-headless";

export interface QuestDef {
  id: QuestId;
  order: number;
  /** PoW quest slug used in SM1:<powQuest>:<powBits>:<passportId> */
  powQuest: string;
  powBits: number;
  /** Optional pool-based verification mode (primary path when available) */
  poolCheck?: {
    minBestDiff: number;
    minWorkers: number;
  };
  /** Advanced lesson unlocked by completing this quest (if any) */
  unlocksSlug?: string;
  /** Whether the PoW can be mined directly in the browser */
  browserSolvable?: boolean;
  copy: Record<
    Locale,
    {
      badge: string;
      title: string;
      summary: string;
      primaryHow: string;
      altHow?: string;
    }
  >;
}

export const QUESTS: QuestDef[] = [
  {
    id: "browser-pow",
    order: 0,
    powQuest: "browser-pow",
    powBits: 14,
    browserSolvable: true,
    copy: {
      pt: {
        badge: "Aprendiz PoW",
        title: "Primeiro Hash Válido no Navegador",
        summary: "Encontre um nonce real com 14 bits zero usando o cabeçalho do seu Passaporte direto no navegador.",
        primaryHow: "Clique em Minerar Desafio aqui mesmo (~16 mil tentativas em média) para gravar sua primeira prova.",
      },
      en: {
        badge: "PoW Apprentice",
        title: "First Valid Hash in the Browser",
        summary: "Find a real nonce with 14 leading zero bits on your Passport header right inside the browser.",
        primaryHow: "Click Mine Challenge right here (~16k tries on average) to record your first proof.",
      },
    },
  },
  {
    id: "lab-pow",
    order: 1,
    powQuest: "lab-pow",
    powBits: 25,
    unlocksSlug: "midstate-gpu",
    copy: {
      pt: {
        badge: "Forja 3D",
        title: "Missão 1 · Forja no Laboratório 3D",
        summary: "Minere seu desafio pessoal de 25 bits (~33 milhões de hashes) no Laboratório 3D do SandraMine ou via CLI.",
        primaryHow: "Copie o código SM1 abaixo, cole na aba 'Desafio do Curso' do Laboratório 3D do SandraMine (ou rode sandra-mine-headless --challenge) e cole o recibo de volta.",
      },
      en: {
        badge: "3D Forge",
        title: "Quest 1 · 3D Lab Forge",
        summary: "Mine your personal 25-bit challenge (~33 million hashes) in SandraMine's 3D Lab or headless CLI.",
        primaryHow: "Copy the SM1 code below, paste it into SandraMine's 3D Lab 'Course Challenge' panel (or run sandra-mine-headless --challenge) and paste the receipt back.",
      },
    },
  },
  {
    id: "stratum-pool",
    order: 2,
    powQuest: "stratum-alt",
    powBits: 27,
    poolCheck: { minBestDiff: 1.0, minWorkers: 1 },
    unlocksSlug: "stratum-v1",
    copy: {
      pt: {
        badge: "Primeiro Share",
        title: "Missão 2 · Primeiro Share Real na Pool",
        summary: "Conecte o SandraMine à public-pool.io ou solo.ckpool.org e atinja bestDifficulty ≥ 1.",
        primaryHow: "Informe seu endereço BTC abaixo para verificarmos seu share ativo na pool pública.",
        altHow: "Sem acesso à porta Stratum (firewall) ou quer ficar 100% offline? Resolva o desafio alternativo de 27 bits no SandraMine.",
      },
      en: {
        badge: "First Share",
        title: "Quest 2 · First Real Pool Share",
        summary: "Connect SandraMine to public-pool.io or solo.ckpool.org and reach bestDifficulty ≥ 1.",
        primaryHow: "Enter your BTC address below so we can verify your active share on the public pool.",
        altHow: "Behind a firewall blocking Stratum ports or prefer staying offline? Solve the 27-bit PoW fallback in SandraMine.",
      },
    },
  },
  {
    id: "fleet-headless",
    order: 3,
    powQuest: "fleet-alt",
    powBits: 28,
    poolCheck: { minBestDiff: 1.0, minWorkers: 2 },
    unlocksSlug: "headless-node",
    copy: {
      pt: {
        badge: "Comandante de Frota",
        title: "Missão 3 · Frota Multi-Máquina ou Headless",
        summary: "Conecte 2 ou mais workers ativos na mesma carteira BTC (ex.: PC + Android ou Raspberry Pi/NAS).",
        primaryHow: "Informe seu endereço BTC para validarmos 2+ máquinas ativas na pool.",
        altHow: "Só tem 1 computador? Rode sandra-mine-headless --challenge (ou no Lab 3D) para resolver o desafio alternativo de 28 bits.",
      },
      en: {
        badge: "Fleet Commander",
        title: "Quest 3 · Multi-Machine Fleet or Headless",
        summary: "Run 2+ active workers on the same BTC address (e.g., desktop + Android or Raspberry Pi/NAS).",
        primaryHow: "Enter your BTC address to verify 2+ active workers on the pool.",
        altHow: "Only have 1 computer? Run sandra-mine-headless --challenge (or the 3D Lab) to solve the 28-bit fallback.",
      },
    },
  },
];

export const QUEST_BY_ID: Record<QuestId, QuestDef> = Object.fromEntries(
  QUESTS.map((q) => [q.id, q])
) as Record<QuestId, QuestDef>;

export const QUEST_BY_UNLOCKED_SLUG: Record<string, QuestDef> = Object.fromEntries(
  QUESTS.filter((q) => q.unlocksSlug).map((q) => [q.unlocksSlug!, q])
);
