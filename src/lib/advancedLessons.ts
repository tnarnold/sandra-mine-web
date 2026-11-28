import type { Locale } from "./i18n";
import type { QuestId } from "./quests";

export interface AdvancedSection {
  heading: string;
  paragraphs: string[];
  code?: string;
  bullets?: string[];
}

export interface AdvancedModule {
  slug: "midstate-gpu" | "stratum-v1" | "headless-node";
  number: number;
  questId: QuestId;
  copy: Record<
    Locale,
    {
      title: string;
      summary: string;
      intro: string;
      sections: AdvancedSection[];
    }
  >;
}

export const ADVANCED_MODULES: AdvancedModule[] = [
  {
    slug: "midstate-gpu",
    number: 10,
    questId: "lab-pow",
    copy: {
      pt: {
        title: "Midstate, SHA em Hardware e Shaders GPU",
        summary: "Como o SandraMine faz milhões de hashes por segundo usando midstate, instruções ARM/x86 e compute shaders WGSL/OpenCL.",
        intro:
          "Você acabou de provar poder computacional real no seu computador. Agora veja os três truques de engenharia que multiplicam o hashrate sem mudar a matemática da loteria.",
        sections: [
          {
            heading: "1. Midstate: cortando 33% do trabalho de graça",
            paragraphs: [
              "O cabeçalho de um bloco Bitcoin tem 80 bytes. O SHA-256 processa blocos de 64 bytes: isso significa que o primeiro hash exige 2 compressões (bytes 0..63 e bytes 64..79 + padding), e o segundo hash exige mais 1 compressão — 3 compressões no total.",
              "Como o nonce fica nos últimos 4 bytes (76..79), os primeiros 64 bytes nunca mudam enquanto testamos os 4,29 bilhões de nonces! Pré-calcular o estado intermediário (midstate) uma única vez reduz cada tentativa de 3 para 2 compressões.",
            ],
            code: `// core/src/work.rs — pré-cálculo do midstate uma vez por WorkUnit
let mut midstate = IV;
compress256(&mut midstate, &[header[..64].try_into().unwrap()]);

// No hot loop, cada nonce faz apenas:
// 1) compress(midstate, block2_com_nonce)
// 2) compress(IV, hash1_com_padding)`,
          },
          {
            heading: "2. Instruções SHA em Hardware (SHA-NI & ARMv8 Crypto)",
            paragraphs: [
              "Em CPUs modernas (Apple Silicon, ARMv8, Ryzen/Intel com SHA-NI), uma única instrução executa 4 rodadas do SHA-256 diretamente no silício. Isso dá um salto de ~6× a 10× sobre a implementação em software.",
              "Em dispositivos ARM de 32 bits rodando em chips de 64 bits (como TVs Android e SBCs), a crate sha2 não ativa essas instruções. Por isso o sandra-core inclui core/src/sha256_arm.c usando intrínsecos NEON (vsha256hq_u32) detectados em runtime via getauxval(AT_HWCAP2).",
            ],
            bullets: [
              "Apple M1: ~6,5 MH/s por thread a 100% (~130× um ESP32 NerdMiner).",
              "Duty cycle real: trabalha um bloco de 8.192 nonces e dorme proporcionalmente para manter a máquina silenciosa.",
              "Filtro rápido: só verifica o hash completo (verify()) quando a palavra 7 do estado final bate o limiar dos 32 bits mais significativos.",
            ],
          },
          {
            heading: "3. Compute Shaders na GPU (WGSL e OpenCL)",
            paragraphs: [
              "Na GPU, milhares de núcleos executam sha256d.wgsl (via wgpu -> Metal/Vulkan/DX12) ou sha256d.cl (via OpenCL carregado dinamicamente para GPUs ARM Mali). Cada dispatch dura ~30 ms adaptativamente para não travar a interface do sistema.",
              "O próximo salto de eficiência está na saída antecipada: como só a palavra s2[7] entra no filtro inicial, as rodadas 61–63 da segunda compressão podem ser descartadas no shader, e as rodadas 0–2 do bloco 2 podem ser pré-calculadas na CPU.",
            ],
          },
        ],
      },
      en: {
        title: "Midstate, Hardware SHA & GPU Shaders",
        summary: "How SandraMine reaches millions of hashes per second with midstate caching, ARM/x86 SHA extensions, and WGSL/OpenCL compute shaders.",
        intro:
          "You just proved real computational work on your machine. Now explore the three engineering techniques that multiply hashrate without changing the odds of any single hash.",
        sections: [
          {
            heading: "1. Midstate: cutting 33% of the work for free",
            paragraphs: [
              "A Bitcoin block header is 80 bytes. SHA-256 processes 64-byte chunks, so the first hash takes 2 compressions (bytes 0..63 and bytes 64..79 + padding), and the second hash takes 1 more — 3 compressions per nonce.",
              "Because the nonce sits in the final 4 bytes (76..79), the first 64 bytes stay identical across all 4.29 billion nonces. Computing the intermediate state (midstate) once per work unit drops each attempt from 3 compressions to 2.",
            ],
            code: `// core/src/work.rs — precompute midstate once per WorkUnit
let mut midstate = IV;
compress256(&mut midstate, &[header[..64].try_into().unwrap()]);

// Inside the hot loop, every nonce only runs:
// 1) compress(midstate, block2_with_nonce)
// 2) compress(IV, hash1_with_padding)`,
          },
          {
            heading: "2. Hardware SHA Instructions (SHA-NI & ARMv8 Crypto)",
            paragraphs: [
              "Modern CPUs (Apple Silicon, ARMv8, x86 with SHA-NI) execute 4 SHA-256 rounds per hardware instruction, yielding a 6×–10× jump over pure software.",
              "On 32-bit ARM builds running on 64-bit cores (e.g. Android TVs), the sha2 crate falls back to software. That is why sandra-core embeds core/src/sha256_arm.c with NEON crypto intrinsics (vsha256hq_u32) enabled at runtime via getauxval(AT_HWCAP2).",
            ],
            bullets: [
              "Apple M1: ~6.5 MH/s per thread at 100% (~130× a physical ESP32 NerdMiner).",
              "True duty-cycle throttling: hashes an 8,192-nonce chunk, then sleeps proportionally to keep fans quiet.",
              "Fast candidate filter: full verification only runs when state word 7 meets the top-32-bit threshold.",
            ],
          },
          {
            heading: "3. GPU Compute Shaders (WGSL & OpenCL)",
            paragraphs: [
              "On the GPU, thousands of threads run sha256d.wgsl (wgpu -> Metal/Vulkan/DX12) or sha256d.cl (dynamically loaded libOpenCL for ARM Mali GPUs). Batch size self-tunes to ~30 ms per dispatch so your desktop stays smooth.",
              "Further optimization comes from early exit: since only s2[7] is checked by the filter, rounds 61–63 of the second compression can be skipped, and rounds 0–2 of block 2 can be precomputed on the CPU.",
            ],
          },
        ],
      },
    },
  },
  {
    slug: "stratum-v1",
    number: 11,
    questId: "stratum-pool",
    copy: {
      pt: {
        title: "Protocolo Stratum v1 por Dentro",
        summary: "Como seu minerador negocia trabalho, extranonce, dificuldade de share e submissão de blocos em JSON-RPC sobre TCP.",
        intro:
          "Por trás da bolinha verde na tela Miner existe um protocolo surpreendentemente simples: linhas JSON separadas por quebra de linha sobre uma única conexão TCP de saída.",
        sections: [
          {
            heading: "1. O aperto de mão: subscribe → suggest_difficulty → authorize",
            paragraphs: [
              "Ao conectar em public-pool.io:21496 ou solo.ckpool.org:3333, o SandraMine envia três mensagens JSON-RPC. A pool responde com seu extranonce1 exclusivo (o identificador da sua sessão) e o tamanho do extranonce2.",
            ],
            code: `→ {"id":1,"method":"mining.subscribe","params":["SandraMine/0.5.0"]}
← {"id":1,"result":[[...],"08000002",4],"error":null}
→ {"id":3,"method":"mining.suggest_difficulty","params":[1.0]}
→ {"id":2,"method":"mining.authorize","params":["bc1q...sm-pc","x"]}
← {"id":2,"result":true,"error":null}`,
          },
          {
            heading: "2. Recebendo trabalho (mining.notify) e montando a coinbase",
            paragraphs: [
              "A pool não envia o bloco inteiro — envia coinb1, coinb2 e apenas o ramo lateral da árvore de Merkle (merkle_branch). Assim, você pode gerar bilhões de combinações diferentes incrementando extranonce2 sem nunca pedir outro trabalho à pool.",
              "Quando um novo bloco surge na rede, a pool envia mining.notify com clean_jobs = true. O SandraMine incrementa job_gen atomicamente para que CPU e GPU descartem imediatamente o bloco velho e não desperdicem energia em shares obsoletos (stale).",
            ],
          },
          {
            heading: "3. Submetendo um share (e quem sabe um bloco!)",
            paragraphs: [
              "Sempre que um hash supera pool_diff, o cliente envia mining.submit com apenas 5 campos: usuário, job_id, extranonce2, ntime e nonce. Se o mesmo hash também bater a dificuldade da rede (net_diff), a pool transmite o bloco completo para a rede Bitcoin e a recompensa vai direto para a sua carteira embutida na coinbase.",
            ],
            bullets: [
              "A pool nunca vê sua chave privada — apenas o script de pagamento do seu endereço público.",
              "O campo sessionId da API da public-pool é o próprio extranonce1, usado pelo módulo fleet.rs para identificar cada máquina.",
            ],
          },
        ],
      },
      en: {
        title: "Inside the Stratum v1 Protocol",
        summary: "How your miner negotiates jobs, extranonce, share difficulty, and block submissions over plain newline-delimited JSON-RPC.",
        intro:
          "Behind the green dot on the Miner screen lies a remarkably simple protocol: newline-delimited JSON messages over a single outbound TCP socket.",
        sections: [
          {
            heading: "1. The handshake: subscribe → suggest_difficulty → authorize",
            paragraphs: [
              "Upon connecting to public-pool.io:21496 or solo.ckpool.org:3333, SandraMine sends three JSON-RPC calls. The pool returns your unique extranonce1 (session ID) and extranonce2 byte length.",
            ],
            code: `→ {"id":1,"method":"mining.subscribe","params":["SandraMine/0.5.0"]}
← {"id":1,"result":[[...],"08000002",4],"error":null}
→ {"id":3,"method":"mining.suggest_difficulty","params":[1.0]}
→ {"id":2,"method":"mining.authorize","params":["bc1q...sm-pc","x"]}
← {"id":2,"result":true,"error":null}`,
          },
          {
            heading: "2. Receiving work (mining.notify) and building the coinbase",
            paragraphs: [
              "The pool never sends every transaction — only coinb1, coinb2, and the Merkle branch siblings. That lets your miner roll extranonce2 to create billions of unique headers locally without asking the pool again.",
              "Whenever a new Bitcoin block is mined worldwide, the pool pushes mining.notify with clean_jobs = true. SandraMine bumps an atomic job_gen so CPU and GPU threads immediately pivot and avoid stale work.",
            ],
          },
          {
            heading: "3. Submitting a share (or a winning block!)",
            paragraphs: [
              "Whenever a hash beats pool_diff, the client sends mining.submit with just 5 fields: worker, job_id, extranonce2, ntime, and nonce. If that hash also beats net_diff, the pool broadcasts the full block and the coinbase pays your BTC address directly.",
            ],
            bullets: [
              "The pool never sees your private key — only the payout script for your public address.",
              "On public-pool, extranonce1 doubles as the sessionId in its stats API, which fleet.rs uses to distinguish machines.",
            ],
          },
        ],
      },
    },
  },
  {
    slug: "headless-node",
    number: 12,
    questId: "fleet-headless",
    copy: {
      pt: {
        title: "Operação Headless, Frota e Nó Próprio",
        summary: "Transforme servidores, NAS e Raspberry Pi em mineradores silenciosos em SCHED_IDLE e aponte sua frota para seu próprio nó Bitcoin.",
        intro:
          "Minerar no desktop é ótimo para aprender. O passo seguinte de soberania é rodar sandra-mine-headless em máquinas silenciosas 24/7 e, idealmente, contra a sua própria instância do public-pool no Umbrel ou Start9.",
        sections: [
          {
            heading: "1. sandra-mine-headless: só usa CPU que sobra",
            paragraphs: [
              "O binário headless roda o mesmo motor sandra-core sem interface gráfica. Por padrão no Linux, ele coloca todas as threads em SCHED_IDLE + nice 19 (só consome ciclos ociosos da CPU) e pausa automaticamente se qualquer zona térmica passar de 80 °C (retomando 5 °C abaixo).",
            ],
            code: `# Gravar carteira e iniciar como serviço systemd ou Docker
sandra-mine-headless --address bc1qSEU_ENDERECO --save
sandra-mine-headless --gpu 100 --max-temp 78

# Também resolve desafios do curso direto pelo terminal:
sandra-mine-headless --challenge SM1:fleet-alt:28:<seu_passport_id>`,
          },
          {
            heading: "2. Somando toda a sua frota",
            paragraphs: [
              "Todas as máquinas com o mesmo endereço BTC aparecem automaticamente agrupadas na pool. O nome padrão sm-<hostname> separa cada dispositivo (ex.: sm-macbook, sm-nas, sm-pi) para que a tela do SandraMine mostre o selo FROTA ×N com o hashrate combinado.",
            ],
          },
          {
            heading: "3. Soberania total: seu próprio nó Bitcoin + Public Pool",
            paragraphs: [
              "Em pools públicas você confia na pool para montar o template de bloco e transmitir o bloco se você vencer. Rodando Bitcoin Core + Public Pool em casa (via Umbrel, Start9 ou Docker), você valida suas próprias transações, escolhe sua política de mempool e paga zero taxa para terceiros.",
            ],
            bullets: [
              "No SandraMine, basta apontar o host da pool para umbrel.local:2018 (ou o IP local do seu nó).",
              "Preencha o campo fleet_url com http://umbrel.local:2019/api/client/{address} para continuar vendo toda a sua frota local no widget.",
            ],
          },
        ],
      },
      en: {
        title: "Headless Fleet & Your Own Bitcoin Node",
        summary: "Turn servers, NAS boxes, and Raspberry Pis into quiet SCHED_IDLE miners and point your fleet at your own sovereign Bitcoin node.",
        intro:
          "Desktop mining is great for learning. The next step in sovereignty is running sandra-mine-headless 24/7 on idle hardware — and pointing your fleet at your own self-hosted Public Pool on Umbrel or Start9.",
        sections: [
          {
            heading: "1. sandra-mine-headless: idle-only CPU & thermal guard",
            paragraphs: [
              "The headless binary runs the exact same sandra-core engine with no UI overhead. On Linux it defaults to SCHED_IDLE + nice 19 (only using leftover CPU cycles) and pauses automatically above 80 °C (resuming 5 °C cooler).",
            ],
            code: `# Save address and run via systemd or Docker
sandra-mine-headless --address bc1qYOUR_ADDRESS --save
sandra-mine-headless --gpu 100 --max-temp 78

# Can also solve course challenges straight from the terminal:
sandra-mine-headless --challenge SM1:fleet-alt:28:<your_passport_id>`,
          },
          {
            heading: "2. Combining your entire fleet",
            paragraphs: [
              "Every machine using the same BTC address groups under one fleet on the pool. The default sm-<hostname> worker name separates each box (e.g. sm-laptop, sm-nas, sm-pi) so SandraMine's display shows the FLEET ×N badge with your combined hashrate.",
            ],
          },
          {
            heading: "3. Full sovereignty: Bitcoin Core + local Public Pool",
            paragraphs: [
              "With a public solo pool you trust the operator to assemble the template and broadcast a winning block. Running Bitcoin Core + Public Pool at home (Umbrel, Start9, or Docker) means you validate every transaction yourself with zero third-party fees.",
            ],
            bullets: [
              "Point SandraMine's pool host to umbrel.local:2018 (or your node's LAN IP).",
              "Set fleet_url to http://umbrel.local:2019/api/client/{address} so your local fleet still aggregates on screen.",
            ],
          },
        ],
      },
    },
  },
];

export const ADVANCED_BY_SLUG = Object.fromEntries(
  ADVANCED_MODULES.map((m) => [m.slug, m])
) as Record<AdvancedModule["slug"], AdvancedModule>;
