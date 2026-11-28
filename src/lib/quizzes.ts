import type { Locale } from "./i18n";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  /** Socratic hint shown on wrong answers without giving away the correct option. */
  hint: string;
  /** Full confirmation shown ONLY after the student picks the right option. */
  explanation: string;
  /** 1-based step number in the lesson where this concept is taught. */
  reviewStep: number;
}

export interface QuickQA {
  question: string;
  answer: string;
  action?: { type: "replay_step" | "prev_step" | "open_quiz" | "none" };
}

/** 100% required (all 3 questions right) to unlock the next lesson. */
export const QUIZ_PASS_MIN = 3;

export const LESSON_QUIZZES: Record<string, Record<Locale, QuizQuestion[]>> = {
  follow: {
    pt: [
      {
        id: "follow-1",
        prompt: "Quando você envia uma transação de Bitcoin, para onde ela vai antes de entrar em um bloco?",
        options: [
          "Para um banco central que aprova a transferência",
          "Para a mempool, a sala de espera compartilhada pelos nós da rede",
          "Direto para a carteira do destinatário sem passar por mineradores",
        ],
        correctIndex: 1,
        hint: "Pense no passo 3 ('A sala de espera'): no Bitcoin não há banco central, mas a transação também não entra no bloco instantaneamente — onde ela aguarda?",
        explanation: "A transação se espalha pelos nós e aguarda na mempool até um minerador incluí-la em um bloco válido.",
        reviewStep: 3,
      },
      {
        id: "follow-2",
        prompt: "Quem decide qual bloco candidato será o próximo adicionado à blockchain?",
        options: [
          "O minerador que encontra primeiro um hash abaixo do alvo da loteria",
          "O computador mais antigo conectado à rede",
          "A votação mensal dos desenvolvedores do Bitcoin",
        ],
        correctIndex: 0,
        hint: "Relembre o passo 5 ('A loteria'): no Bitcoin ninguém vota nem depende de antiguidade — o critério é uma disputa matemática.",
        explanation: "A escolha é uma loteria matemática (Proof of Work): vence quem achar um cabeçalho cujo hash passe no alvo.",
        reviewStep: 5,
      },
      {
        id: "follow-3",
        prompt: "O que acontece depois que um bloco é encontrado e validado pelos outros nós?",
        options: [
          "Todas as transações da mempool são apagadas para sempre",
          "Ele se conecta ao bloco anterior na corrente e as transações dele são confirmadas",
          "Os mineradores param de trabalhar por 24 horas",
        ],
        correctIndex: 1,
        hint: "Veja o nome do passo 6 ('Entra na corrente'): o novo bloco encaixa no anterior e confirma apenas as transações que estavam dentro dele.",
        explanation: "Cada bloco referencia o anterior formando a blockchain; assim sua transação ganha sua primeira confirmação.",
        reviewStep: 6,
      },
    ],
    en: [
      {
        id: "follow-1",
        prompt: "After you send a Bitcoin transaction, where does it wait before entering a block?",
        options: [
          "In a central bank approval queue",
          "In the mempool, the waiting room maintained by network nodes",
          "Directly inside the recipient's wallet with no mining involved",
        ],
        correctIndex: 1,
        hint: "Think back to step 3 ('The waiting room'): Bitcoin has no central bank, yet transactions don't land in a block instantly — where do they wait?",
        explanation: "Nodes relay the transaction into their mempool until a miner includes it in a valid block.",
        reviewStep: 3,
      },
      {
        id: "follow-2",
        prompt: "How does the network pick which candidate block gets added next?",
        options: [
          "The miner who first finds a hash below the network target wins",
          "The oldest computer connected to the network decides",
          "A monthly vote by Bitcoin developers",
        ],
        correctIndex: 0,
        hint: "Revisit step 5 ('The lottery'): there is no vote or seniority — what mathematical contest decides the winner?",
        explanation: "Mining is a Proof-of-Work lottery: the first valid header hash under the target wins the right to add the block.",
        reviewStep: 5,
      },
      {
        id: "follow-3",
        prompt: "What happens once a valid block is found and checked by other nodes?",
        options: [
          "Every remaining transaction in the mempool is deleted",
          "It links onto the previous block in the chain, confirming its transactions",
          "Miners pause for 24 hours before trying again",
        ],
        correctIndex: 1,
        hint: "Check step 6 ('Joins the chain'): how does the new block connect to history, and what happens to the transactions inside it?",
        explanation: "The block references the previous block hash, extending the chain and giving its transactions their first confirmation.",
        reviewStep: 6,
      },
    ],
  },

  hash: {
    pt: [
      {
        id: "hash-1",
        prompt: "Qual é o tamanho do resultado de um SHA-256, seja para uma palavra curta ou um livro inteiro?",
        options: [
          "Cresce proporcionalmente ao tamanho do texto",
          "Sempre exatamente 256 bits (64 caracteres hexadecimais)",
          "Sempre 80 bytes",
        ],
        correctIndex: 1,
        hint: "O próprio nome 'SHA-256' já dá uma pista! Veja o passo 2 ('Sempre do mesmo tamanho').",
        explanation: "Uma função hash sempre produz uma saída de tamanho fixo: no SHA-256 são sempre 256 bits (32 bytes / 64 dígitos hex).",
        reviewStep: 2,
      },
      {
        id: "hash-2",
        prompt: "O que acontece com o hash SHA-256 quando você altera apenas uma letra na entrada?",
        options: [
          "Muda apenas o último caractere do hash",
          "Muda completamente (cerca de metade dos bits vira — efeito avalanche)",
          "O hash continua igual se a palavra tiver o mesmo comprimento",
        ],
        correctIndex: 1,
        hint: "Volte ao passo 4 ('Mude uma letra') e observe quantos dígitos do hash mudaram quando você trocou um caractere.",
        explanation: "Pelo efeito avalanche, mudar 1 único bit na entrada produz um hash totalmente imprevisível.",
        reviewStep: 4,
      },
      {
        id: "hash-3",
        prompt: "Olhando apenas para o hash final, é possível fazer a conta ao contrário para descobrir a entrada?",
        options: [
          "Sim, usando uma fórmula inversa simples",
          "Não — funções hash criptográficas são de mão única; só dá para testar entradas",
          "Sim, se você souber a data em que o hash foi calculado",
        ],
        correctIndex: 1,
        hint: "Releia o título do passo 5 ('Não dá para voltar'): pense se o SHA-256 funciona nos dois sentidos ou só em uma direção.",
        explanation: "SHA-256 é de mão única (pré-imagem resistente). É por isso que minerar exige tentativa e erro.",
        reviewStep: 5,
      },
    ],
    en: [
      {
        id: "hash-1",
        prompt: "What is the output size of SHA-256, whether you hash one word or an entire book?",
        options: [
          "It grows proportionally with the input length",
          "Always exactly 256 bits (64 hex characters)",
          "Always 80 bytes",
        ],
        correctIndex: 1,
        hint: "The number in 'SHA-256' itself is a big clue! Check step 2 ('Always the same size').",
        explanation: "SHA-256 always outputs a fixed 256-bit fingerprint (32 bytes / 64 hex characters).",
        reviewStep: 2,
      },
      {
        id: "hash-2",
        prompt: "What happens to a SHA-256 hash when you change a single letter in the input?",
        options: [
          "Only the last hex character changes",
          "The entire hash scrambles (~50% of its bits flip — the avalanche effect)",
          "Nothing changes as long as the string length stays the same",
        ],
        correctIndex: 1,
        hint: "Look back at step 4 ('Change one letter') and see how much of the fingerprint changed from a tiny edit.",
        explanation: "The avalanche effect makes the output completely unpredictable from even a 1-bit tweak.",
        reviewStep: 4,
      },
      {
        id: "hash-3",
        prompt: "Given only the resulting hash, can you mathematically invert SHA-256 to recover the input?",
        options: [
          "Yes, using a simple reverse formula",
          "No — cryptographic hashes are one-way; you can only guess and check",
          "Yes, if you know the timestamp when it was hashed",
        ],
        correctIndex: 1,
        hint: "Check step 5 ('No going back'): can you run SHA-256 backwards, or only forward by testing guesses?",
        explanation: "SHA-256 is one-way, which is why miners must brute-force inputs instead of solving an equation.",
        reviewStep: 5,
      },
    ],
  },

  merkle: {
    pt: [
      {
        id: "merkle-1",
        prompt: "Como a árvore de Merkle reduz milhares de transações a um único resumo de 32 bytes?",
        options: [
          "Concatenando e fazendo hash das transações em pares, nível por nível, até sobrar uma raiz",
          "Escolhendo apenas o hash da transação de maior valor",
          "Compactando todas as transações com ZIP",
        ],
        correctIndex: 0,
        hint: "Relembre os passos 2 e 3 ('De duas em duas' → 'Até sobrar um'): como cada nível da árvore é construído?",
        explanation: "Os hashes das transações são combinados dois a dois repetidamente até formar uma única Merkle Root.",
        reviewStep: 2,
      },
      {
        id: "merkle-2",
        prompt: "Se alguém alterar um único centavo em uma transação no meio do bloco, o que acontece com a Merkle Root?",
        options: [
          "Nada, porque ela só resume a primeira e a última transação",
          "A mudança sobe pelo ramo e altera completamente a Merkle Root no cabeçalho",
          "Apenas o tamanho do bloco muda",
        ],
        correctIndex: 1,
        hint: "Veja o passo 4 ('Mexeu em uma, muda tudo'): cada nó da árvore depende dos dois filhos abaixo dele — o que acontece até o topo?",
        explanation: "Qualquer alteração em qualquer transação muda todos os hashes acima dela até a raiz no cabeçalho de 80 bytes.",
        reviewStep: 4,
      },
      {
        id: "merkle-3",
        prompt: "Qual é o tamanho exato do cabeçalho do bloco que o minerador efetivamente passa pelo SHA-256 duplo?",
        options: ["1 megabyte", "80 bytes", "4.096 bytes"],
        correctIndex: 1,
        hint: "Confira o passo 5: o bloco inteiro pode ter megabytes, mas o cabeçalho resumido tem um tamanho fixo bem pequeno (em bytes).",
        explanation: "Mesmo com milhares de transações no bloco, o minerador faz hash apenas do cabeçalho fixo de 80 bytes.",
        reviewStep: 5,
      },
    ],
    en: [
      {
        id: "merkle-1",
        prompt: "How does a Merkle tree condense thousands of transactions into one 32-byte summary?",
        options: [
          "By hashing transactions in pairs, level by level, until a single root remains",
          "By keeping only the hash of the highest-value transaction",
          "By compressing the block with ZIP",
        ],
        correctIndex: 0,
        hint: "Revisit steps 2 and 3 ('Two by two' → 'Until one remains'): how are hashes combined at each layer?",
        explanation: "Transaction hashes are paired and hashed upward repeatedly into one 32-byte Merkle root.",
        reviewStep: 2,
      },
      {
        id: "merkle-2",
        prompt: "If someone alters one satoshi in a single transaction, what happens to the Merkle root?",
        options: [
          "Nothing, because it only covers the first and last transactions",
          "The change cascades up the branch and completely changes the Merkle root",
          "Only the block's byte size changes",
        ],
        correctIndex: 1,
        hint: "Think about step 4 ('Touch one, change everything'): every parent hashes its two children all the way to the top.",
        explanation: "Any tamper propagates all the way up to the Merkle root inside the 80-byte block header.",
        reviewStep: 4,
      },
      {
        id: "merkle-3",
        prompt: "How large is the block header that miners actually double-hash?",
        options: ["1 megabyte", "80 bytes", "4,096 bytes"],
        correctIndex: 1,
        hint: "Check step 5: the full block can be megabytes, but the header itself is tiny and fixed-size.",
        explanation: "Regardless of how many transactions are in the block, miners only hash the fixed 80-byte header.",
        reviewStep: 5,
      },
    ],
  },

  nonce: {
    pt: [
      {
        id: "nonce-1",
        prompt: "Qual campo do cabeçalho o minerador varia a cada tentativa para gerar um hash novo?",
        options: ["O campo nonce (número de 32 bits)", "O endereço da carteira do destinatário", "A versão do protocolo Bitcoin"],
        correctIndex: 0,
        hint: "Olhe para o passo 1 ('Um bilhete numerado'): qual campo no final do cabeçalho de 80 bytes muda a cada hash testado?",
        explanation: "O nonce é um contador de 32 bits (0 até ~4,29 bilhões) variado no laço interno da mineração.",
        reviewStep: 1,
      },
      {
        id: "nonce-2",
        prompt: "Em hexadecimal, exigir UM dígito zero a mais no início do hash multiplica o trabalho médio por quanto?",
        options: ["2× mais trabalho", "10× mais trabalho", "16× mais trabalho"],
        correctIndex: 2,
        hint: "Quantos símbolos existem no sistema hexadecimal (0–9 e A–F)? Cada posição tem exatamente essa quantidade de possibilidades (passo 4).",
        explanation: "Cada dígito hexadecimal tem 16 possibilidades (4 bits), então cada zero hex extra exige 16× mais tentativas em média.",
        reviewStep: 4,
      },
      {
        id: "nonce-3",
        prompt: "O que o minerador faz quando testa todos os 4,29 bilhões de valores possíveis do nonce sem achar um bloco?",
        options: [
          "Desiste até alguém encontrar outro bloco",
          "Muda o extranonce na coinbase (mudando a Merkle Root) ou o horário e recomeça o nonce do zero",
          "Repete os mesmos nonces esperando sorte diferente",
        ],
        correctIndex: 1,
        hint: "Releia o passo 5 ('E quando os nonces acabam?'): repetir o mesmo cabeçalho daria sempre o mesmo hash — o que o minerador pode alterar para criar um cabeçalho inédito?",
        explanation: "Incrementar o extranonce altera a coinbase e a Merkle Root, abrindo mais 4,29 bilhões de cabeçalhos inéditos.",
        reviewStep: 5,
      },
    ],
    en: [
      {
        id: "nonce-1",
        prompt: "Which header field does a miner increment on each attempt to produce a fresh hash?",
        options: ["The 32-bit nonce field", "The recipient's wallet address", "The Bitcoin protocol version"],
        correctIndex: 0,
        hint: "Check step 1 ('A numbered ticket'): which field at the end of the 80-byte header changes on every roll?",
        explanation: "The nonce is a 32-bit counter (0 to ~4.29 billion) swept inside the miner's inner loop.",
        reviewStep: 1,
      },
      {
        id: "nonce-2",
        prompt: "Requiring ONE extra leading hexadecimal zero multiplies the average work by how much?",
        options: ["2× more work", "10× more work", "16× more work"],
        correctIndex: 2,
        hint: "How many symbols exist in hexadecimal (0–9 and A–F)? Each hex digit has that many equally likely outcomes (step 4).",
        explanation: "Each hex character represents 4 bits (16 possibilities), so one more leading hex zero means 16× more tries on average.",
        reviewStep: 4,
      },
      {
        id: "nonce-3",
        prompt: "What does a miner do after exhausting all 4.29 billion 32-bit nonce values?",
        options: [
          "Stops mining until someone else finds a block",
          "Changes extranonce in the coinbase (producing a new Merkle root) or timestamp and sweeps nonce again",
          "Re-hashes the exact same nonces hoping for luck",
        ],
        correctIndex: 1,
        hint: "Check step 5 ('What when nonces run out?'): hashing the same header twice always yields the same hash — what else can change to get a fresh header?",
        explanation: "Rolling extranonce changes the coinbase and Merkle root, creating a brand-new 4.29-billion nonce space.",
        reviewStep: 5,
      },
    ],
  },

  difficulty: {
    pt: [
      {
        id: "difficulty-1",
        prompt: "Se o hashrate global da rede dobrar de repente, o que acontece no curto prazo antes do ajuste?",
        options: [
          "Os blocos passam a ser encontrados mais rápido (em média ~5 min em vez de 10 min)",
          "A rede congela até metade dos mineradores desligar",
          "O prêmio do bloco cai pela metade imediatamente",
        ],
        correctIndex: 0,
        hint: "Pense no passo 2 ('Mais mineradores, blocos mais rápidos'): se a rede compra o dobro de bilhetes por segundo para o mesmo alvo, o prêmio sai mais devagar ou mais rápido?",
        explanation: "Com o dobro de bilhetes por segundo para o mesmo alvo, blocos saem no dobro da velocidade até o próximo ajuste.",
        reviewStep: 2,
      },
      {
        id: "difficulty-2",
        prompt: "A cada quantos blocos o protocolo Bitcoin recalcula automaticamente a dificuldade?",
        options: ["A cada 10 blocos", "A cada 2.016 blocos (~2 semanas)", "A cada 210.000 blocos (~4 anos)"],
        correctIndex: 1,
        hint: "Não confunda o halving (4 anos) com o ajuste de dificuldade (~2 semanas): quantos blocos de 10 minutos cabem em 14 dias? (passo 3).",
        explanation: "A cada 2.016 blocos o protocolo compara o tempo real gasto com as 2 semanas esperadas e ajusta o alvo.",
        reviewStep: 3,
      },
      {
        id: "difficulty-3",
        prompt: "O intervalo de ~10 minutos entre blocos é um relógio exato?",
        options: [
          "Sim, o protocolo só libera um bloco quando o cronômetro bate 10:00",
          "Não — é uma média estatística; um bloco pode sair em 1 minuto ou levar 40 minutos",
          "Sim, controlado pelos servidores da mempool.space",
        ],
        correctIndex: 1,
        hint: "Lembre do título do passo 1 ('Uma loteria, não um relógio'): sorteios aleatórios acontecem em intervalo fixo ou apenas têm uma média?",
        explanation: "Minerar é um processo de Poisson (loteria contínua): 10 minutos é apenas o tempo médio esperado.",
        reviewStep: 1,
      },
    ],
    en: [
      {
        id: "difficulty-1",
        prompt: "If global network hashrate suddenly doubles, what happens before the next retarget?",
        options: [
          "Blocks are found faster (~5 minutes on average instead of 10)",
          "The network halts until half the miners turn off",
          "The block subsidy immediately halves",
        ],
        correctIndex: 0,
        hint: "Think about step 2 ('More miners, faster blocks'): with twice as many tickets per second against the same target, how does block arrival speed change?",
        explanation: "Twice as many hashes per second against the same target means blocks arrive twice as fast until difficulty adjusts.",
        reviewStep: 2,
      },
      {
        id: "difficulty-2",
        prompt: "How often does Bitcoin automatically recalculate mining difficulty?",
        options: ["Every 10 blocks", "Every 2,016 blocks (~2 weeks)", "Every 210,000 blocks (~4 years)"],
        correctIndex: 1,
        hint: "Don't mix up the halving (~4 years) with the difficulty retarget (~2 weeks): how many 10-minute blocks fit in 14 days? (step 3).",
        explanation: "Every 2,016 blocks, nodes compare actual elapsed time against the 2-week target and retarget automatically.",
        reviewStep: 3,
      },
      {
        id: "difficulty-3",
        prompt: "Is the ~10-minute interval between blocks a strict timer?",
        options: [
          "Yes, a block can only be released at exactly 10:00",
          "No — it is a statistical average; a block can arrive in 1 minute or take 40 minutes",
          "Yes, synchronized by mempool.space servers",
        ],
        correctIndex: 1,
        hint: "Remember step 1 ('A lottery, not a clock'): do random draws land on a fixed schedule or only average out over time?",
        explanation: "Mining is a memoryless lottery: 10 minutes is the average, not a countdown clock.",
        reviewStep: 1,
      },
    ],
  },

  odds: {
    pt: [
      {
        id: "odds-1",
        prompt: "Se seu minerador já rodou 30 dias sem achar um bloco, a chance no próximo hash é maior?",
        options: [
          "Sim, porque os hashes ruins já foram eliminados",
          "Não — a loteria não tem memória; cada hash tem exatamente a mesma chance independente",
          "Sim, o protocolo dá bônus de fidelidade após 30 dias",
        ],
        correctIndex: 1,
        hint: "Pense em jogar um dado (passo 4, 'A loteria não tem memória'): tirar vários números ruins muda a chance do próximo lançamento?",
        explanation: "Cada hash é um sorteio independente. Ter minerado por dias ou anos não 'acumula progresso' rumo a um bloco.",
        reviewStep: 4,
      },
      {
        id: "odds-2",
        prompt: "De que depende a fração de blocos que um minerador espera encontrar ao longo do tempo?",
        options: [
          "Da razão entre o seu hashrate e o hashrate total da rede",
          "Do saldo de BTC que já existe na sua carteira",
          "Da velocidade da sua internet em Mbps",
        ],
        correctIndex: 0,
        hint: "No passo 2 ('Faça a conta'), compare os seus bilhetes por segundo com o total de bilhetes por segundo do mundo todo.",
        explanation: "Sua probabilidade em cada bloco é simplesmente seu_hashrate ÷ hashrate_global.",
        reviewStep: 2,
      },
      {
        id: "odds-3",
        prompt: "Como calcular aproximadamente quantos hashes em média a rede inteira faz para achar 1 bloco?",
        options: ["dificuldade × 2³²", "altura_do_bloco × 10", "taxa_sat_vB × 1.000"],
        correctIndex: 0,
        hint: "Lembre que a dificuldade 1 equivale a varrer um espaço completo de nonce de 32 bits (2³²). O que acontece quando multiplicamos pela dificuldade atual?",
        explanation: "Dificuldade 1 equivale em média a 2³² (~4,29 bilhões) hashes; logo, para dificuldade D, são D × 2³² hashes.",
        reviewStep: 2,
      },
    ],
    en: [
      {
        id: "odds-1",
        prompt: "If your miner has run for 30 days without finding a block, are your odds on the next hash higher?",
        options: [
          "Yes, because bad hashes have already been ruled out",
          "No — mining is memoryless; every single hash has the exact same independent probability",
          "Yes, the protocol grants a loyalty bonus after 30 days",
        ],
        correctIndex: 1,
        hint: "Think about rolling a die (step 4, 'The lottery has no memory'): do past misses change the next roll's odds?",
        explanation: "Mining has no progress bar: past tries never make the next hash more likely to win.",
        reviewStep: 4,
      },
      {
        id: "odds-2",
        prompt: "What determines your share of expected blocks over time?",
        options: [
          "Your hashrate divided by the total network hashrate",
          "How much BTC is already sitting in your wallet",
          "Your internet download speed in Mbps",
        ],
        correctIndex: 0,
        hint: "In step 2 ('Do the math'), compare how many tickets per second you buy against the entire network's tickets per second.",
        explanation: "Your chance on any block is simply your_hashrate / network_hashrate.",
        reviewStep: 2,
      },
      {
        id: "odds-3",
        prompt: "Roughly how many hashes does it take on average to find one block at difficulty D?",
        options: ["D × 2³²", "block_height × 10", "fee_rate × 1,000"],
        correctIndex: 0,
        hint: "Difficulty 1 corresponds to one full 32-bit nonce sweep (2³²). How does that scale with difficulty D?",
        explanation: "Difficulty 1 requires ~2³² hashes on average, so difficulty D requires ~D × 2³² hashes.",
        reviewStep: 2,
      },
    ],
  },

  pool: {
    pt: [
      {
        id: "pool-1",
        prompt: "Qual é a diferença principal entre minerar em uma pool compartilhada e minerar solo?",
        options: [
          "A pool compartilhada aumenta magicamente a chance por hash",
          "A pool compartilhada divide o prêmio proporcionalmente (menos variância); no solo é tudo ou nada",
          "Minerar solo exige entregar sua chave privada à pool",
        ],
        correctIndex: 1,
        hint: "Compare os passos 1 e 2 ('Solo: tudo ou nada' vs. 'Pool: a mesma média, sem sustos'): muda o valor esperado por hash ou só como o prêmio é dividido?",
        explanation: "O valor esperado por hash é o mesmo (menos taxas da pool); pools tradicionais só suavizam a variância.",
        reviewStep: 2,
      },
      {
        id: "pool-2",
        prompt: "Para que servem os 'shares' enviados pelo minerador para a pool?",
        options: [
          "São hashes que batem um alvo mais fácil e provam que você está trabalhando de verdade",
          "São pequenas frações de Bitcoin mineradas fora da blockchain",
          "São confirmações das transações dos outros usuários",
        ],
        correctIndex: 0,
        hint: "Reveja o passo 3 ('Como a pool sabe quem trabalhou?'): achar um bloco é raríssimo, então como o minerador prova seu esforço com frequência?",
        explanation: "Um share é uma prova estatística de trabalho: no solo não paga nada, mas confirma que sua máquina está ativa.",
        reviewStep: 3,
      },
      {
        id: "pool-3",
        prompt: "Por que o SandraMine usa pools solo (como public-pool.io ou ckpool) em vez de pools compartilhadas?",
        options: [
          "Porque em pool compartilhada um PC/ESP32 ganharia centavos abaixo do saque mínimo; no solo você segura um bilhete inteiro de loteria",
          "Porque pools compartilhadas não aceitam endereços bc1",
          "Porque pools solo garantem 1 bloco por mês",
        ],
        correctIndex: 0,
        hint: "Pense no passo 5 ('Por que o SandraMine minera solo'): quanto um computador doméstico receberia numa pool dividida com fazendas de ASICs?",
        explanation: "Com hashrate pequeno, pool compartilhada nunca atinge o mínimo de saque; o modo solo mantém a diversão da loteria sem conta nem custódia.",
        reviewStep: 5,
      },
    ],
    en: [
      {
        id: "pool-1",
        prompt: "What is the main difference between a shared pool and solo mining?",
        options: [
          "A shared pool increases the probability of each hash",
          "A shared pool splits rewards proportionally (lower variance); solo is all-or-nothing",
          "Solo mining requires giving your private key to the pool",
        ],
        correctIndex: 1,
        hint: "Compare steps 1 and 2: does pooling change the expected value of a hash, or only how variance and rewards are split?",
        explanation: "Expected value per hash is the same (minus pool fees); shared pools trade jackpot upside for steady payouts.",
        reviewStep: 2,
      },
      {
        id: "pool-2",
        prompt: "What is the purpose of 'shares' submitted to a pool?",
        options: [
          "They are hashes meeting an easier target that prove your miner is genuinely doing work",
          "They are mini-Bitcoins minted off-chain",
          "They confirm other users' transactions",
        ],
        correctIndex: 0,
        hint: "Check step 3 ('How does the pool know who worked?'): finding a real block is rare, so how do you prove ongoing work?",
        explanation: "Shares prove your hashrate statistically; in solo mode they pay nothing but confirm your miner is alive and working.",
        reviewStep: 3,
      },
      {
        id: "pool-3",
        prompt: "Why does SandraMine mine solo instead of on a shared pool?",
        options: [
          "Small hardware would earn dust below payout thresholds on a shared pool; solo keeps a real full-block lottery ticket with no account",
          "Shared pools reject bc1 addresses",
          "Solo pools guarantee one block per month",
        ],
        correctIndex: 0,
        hint: "Think about step 5: what happens when a tiny home device splits rewards with giant ASIC farms?",
        explanation: "Solo mode avoids dust payouts and sign-ups while giving you a real ticket for the full block reward.",
        reviewStep: 5,
      },
    ],
  },

  fees: {
    pt: [
      {
        id: "fees-1",
        prompt: "Na fila do mempool, o que determina se uma transação tem prioridade para entrar no próximo bloco?",
        options: [
          "O valor em reais ou BTC que está sendo transferido",
          "A taxa paga por unidade de espaço ocupado (sat/vB)",
          "A ordem alfabética do endereço de destino",
        ],
        correctIndex: 1,
        hint: "Lembre da analogia dos passos 1 e 2 ('Um ônibus com lugares limitados' / 'Paga-se por byte'): o que o minerador quer maximizar por assento ocupado?",
        explanation: "Espaço no bloco é escasso (~1 MvB); mineradores ordenam transações por taxa por vByte (sat/vB), não pelo valor enviado.",
        reviewStep: 2,
      },
      {
        id: "fees-2",
        prompt: "De onde vem a recompensa total que um minerador ganha ao achar um bloco?",
        options: [
          "Subsídio de moedas novas (halving a cada 210 mil blocos) + soma de todas as taxas do bloco",
          "Apenas das taxas de transação desde 2009",
          "De uma assinatura mensal paga pelos usuários",
        ],
        correctIndex: 0,
        hint: "Olhe o título do passo 5 ('Moedas novas e taxas'): são duas partes somadas na transação coinbase.",
        explanation: "A coinbase paga o subsídio atual (3,125 BTC) somado às taxas de todas as transações incluídas no bloco.",
        reviewStep: 5,
      },
      {
        id: "fees-3",
        prompt: "Se você enviou uma transação com taxa baixa e a rede ficou cheia, o que acontece?",
        options: [
          "Seus bitcoins são perdidos para sempre",
          "Ela apenas aguarda mais tempo na mempool (e pode ser acelerada com RBF ou CPFP)",
          "A rede cobra a diferença do seu cartão automaticamente",
        ],
        correctIndex: 1,
        hint: "Releia o passo 4 ('Ficou presa?'): uma transação não confirmada nunca some com seu dinheiro — o que acontece enquanto ela espera?",
        explanation: "Transação pendente não perde fundos: ela espera espaço ou pode ter a taxa aumentada via RBF/CPFP.",
        reviewStep: 4,
      },
    ],
    en: [
      {
        id: "fees-1",
        prompt: "In the mempool, what determines a transaction's priority for the next block?",
        options: [
          "The total BTC amount being sent",
          "The fee paid per virtual byte of block space (sat/vB)",
          "Alphabetical order of the destination address",
        ],
        correctIndex: 1,
        hint: "Recall the bus analogy in steps 1–2 ('Limited seats' / 'Paid by the byte'): what does a miner maximize per byte of space?",
        explanation: "Block space (~1 MvB) is scarce, so miners prioritize transactions by fee rate (sat/vB), not payment size.",
        reviewStep: 2,
      },
      {
        id: "fees-2",
        prompt: "What makes up a winning miner's total block reward?",
        options: [
          "The newly minted subsidy (halving every 210,000 blocks) + all transaction fees in the block",
          "Only transaction fees since 2009",
          "A monthly subscription paid by wallet users",
        ],
        correctIndex: 0,
        hint: "Look at step 5 ('New coins and fees'): the coinbase combines two distinct sources of BTC.",
        explanation: "The coinbase pays out the current subsidy (3.125 BTC) plus every transaction fee inside that block.",
        reviewStep: 5,
      },
      {
        id: "fees-3",
        prompt: "If you broadcast a transaction with a low fee while the mempool is busy, what happens?",
        options: [
          "Your bitcoins are permanently lost",
          "It simply waits longer in the mempool (and can be bumped with RBF or CPFP)",
          "Miners automatically deduct extra BTC from your wallet",
        ],
        correctIndex: 1,
        hint: "Revisit step 4 ('Stuck?'): unconfirmed funds aren't destroyed — what options exist while waiting?",
        explanation: "Unconfirmed transactions are never lost: they wait for space or can be accelerated using RBF/CPFP.",
        reviewStep: 4,
      },
    ],
  },

  nerdminer: {
    pt: [
      {
        id: "nerdminer-1",
        prompt: "Na tela principal do SandraMine/NerdMiner, o que indica o número 'Best Difficulty'?",
        options: [
          "Quantos blocos válidos você já ganhou",
          "O quão perto seu melhor hash até agora chegou do alvo da rede",
          "A temperatura atual do processador",
        ],
        correctIndex: 1,
        hint: "Veja o passo 2 ('O placar'): pense no significado literal de 'Melhor Dificuldade' — é o seu recorde pessoal de aproximação do alvo.",
        explanation: "Best Difficulty registra seu 'recorde pessoal': o hash com mais zeros que sua máquina já sorteou.",
        reviewStep: 2,
      },
      {
        id: "nerdminer-2",
        prompt: "O que significa a bolinha verde ao lado do ícone de Wi-Fi na tela Miner?",
        options: [
          "Que você já ganhou um bloco",
          "Que o minerador está conectado e autorizado na pool Stratum recebendo trabalho",
          "Que a GPU está em 100%",
        ],
        correctIndex: 1,
        hint: "Ela fica justamente ao lado do ícone de rede/Wi-Fi — o que indica verde vs. vermelho na comunicação com a pool?",
        explanation: "A bolinha verde confirma conexão ativa com a pool (se ficar vermelha, normalmente há bloqueio de firewall na porta de saída).",
        reviewStep: 1,
      },
      {
        id: "nerdminer-3",
        prompt: "Você concluiu as 9 lições fundamentais! Qual é o próximo passo na trilha prática?",
        options: [
          "Resolver as 3 Missões PoW usando o SandraMine (Lab 3D / CLI / Pool) para destravar os módulos avançados e emitir seu Certificado PoW",
          "Compartilhar sua seed phrase no site",
          "Desinstalar o Rust",
        ],
        correctIndex: 0,
        hint: "Lembre da regra de ouro de segurança (nunca compartilhar seed phrase!) e do objetivo da Trilha Avançada do curso.",
        explanation: "Na Trilha Avançada você aplica tudo na prática com provas criptográficas reais SM1 e emite seu Certificado verificável!",
        reviewStep: 5,
      },
    ],
    en: [
      {
        id: "nerdminer-1",
        prompt: "On the SandraMine/NerdMiner main screen, what does 'Best Difficulty' measure?",
        options: [
          "How many valid blocks you have won",
          "How close your best hash so far has gotten to the network target",
          "Your CPU temperature",
        ],
        correctIndex: 1,
        hint: "Look at step 2 ('The scoreboard'): think about what 'Best Difficulty' literally tracks — your personal record hash.",
        explanation: "Best Difficulty tracks your personal record — the luckiest hash your miner has rolled so far.",
        reviewStep: 2,
      },
      {
        id: "nerdminer-2",
        prompt: "What does the green dot next to the Wi-Fi icon on the Miner screen indicate?",
        options: [
          "You already won a block",
          "Your miner is connected and authorized on the Stratum pool receiving jobs",
          "Your GPU is running at 100%",
        ],
        correctIndex: 1,
        hint: "It sits right next to the Wi-Fi/network icon — what does green vs. red tell you about pool connectivity?",
        explanation: "Green means the outbound Stratum connection to your pool is live and authorized.",
        reviewStep: 1,
      },
      {
        id: "nerdminer-3",
        prompt: "You finished the 9 foundational lessons! What is the next step in the practical track?",
        options: [
          "Complete the 3 PoW Quests in SandraMine (3D Lab / CLI / Pool) to unlock the advanced modules and mint your PoW Certificate",
          "Paste your seed phrase into the website",
          "Uninstall Rust",
        ],
        correctIndex: 0,
        hint: "Remember the golden security rule (never share a seed phrase!) and what comes next in the Advanced Track.",
        explanation: "The Advanced Track turns theory into real SM1 Proof-of-Work receipts and unlocks your verifiable certificate!",
        reviewStep: 5,
      },
    ],
  },
};

/** Curated quick-help Q&A per lesson (gives conceptual hints without leaking quiz answers). */
export const LESSON_QUICK_QA: Record<string, Record<Locale, QuickQA[]>> = {
  default: {
    pt: [
      {
        question: "Pode repetir a animação deste passo?",
        answer: "Claro! Repeti a animação do passo atual para você observar com calma.",
        action: { type: "replay_step" },
      },
      {
        question: "Me dá uma dica para acertar 100% no quiz?",
        answer: "Observe o conceito central de cada passo e o que está destacado em laranja na cena. Se errar uma pergunta, eu te dou uma pista para você mesmo chegar à resposta!",
      },
      {
        question: "Quero ir para o quiz desta lição",
        answer: "Abrindo o quiz! Lembre: você precisa de 100% (3/3) para destravar a próxima lição.",
        action: { type: "open_quiz" },
      },
    ],
    en: [
      {
        question: "Can you replay this step's animation?",
        answer: "Sure! I replayed the current step animation so you can watch it again.",
        action: { type: "replay_step" },
      },
      {
        question: "Give me a hint to score 100% on the quiz",
        answer: "Focus on the main idea of each step and the orange highlights in the scene. If you miss a question, ask me for a clue and we'll work it out together!",
      },
      {
        question: "Take me to this lesson's quiz",
        answer: "Opening the quiz! Remember: you need 100% (3/3) to unlock the next lesson.",
        action: { type: "open_quiz" },
      },
    ],
  },
  hash: {
    pt: [
      {
        question: "Dica: como pensar no SHA-256 sem decoreba?",
        answer: "Pense numa máquina de fazer vitamina: qualquer quantidade de frutas sempre gera 1 copo do mesmo tamanho, mudar 1 morango muda totalmente o sabor, e não dá para reconstruir as frutas olhando o copo.",
      },
    ],
    en: [
      {
        question: "Hint: how should I picture SHA-256?",
        answer: "Think of a blender: any amount of fruit produces one fixed-size cup, changing one berry changes the whole flavor, and you can never un-blend it back into whole fruit.",
      },
    ],
  },
  nonce: {
    pt: [
      {
        question: "Dica: por que existem nonce e extranonce?",
        answer: "O nonce é um contador rápido que cabe no cabeçalho, mas tem um limite (~4,29 bilhões). Pense em o que o minerador pode mudar dentro do bloco para gerar uma Merkle Root nova quando esse contador vira.",
      },
    ],
    en: [
      {
        question: "Hint: why do we need both nonce and extranonce?",
        answer: "Nonce is a fast counter inside the header, but it tops out around 4.29 billion. Think about what inside the block can change to produce a fresh Merkle root once that counter wraps around.",
      },
    ],
  },
};

export function getLessonQuiz(slug: string, locale: Locale): QuizQuestion[] {
  return LESSON_QUIZZES[slug]?.[locale] ?? [];
}

export function getLessonQuickQA(slug: string, locale: Locale): QuickQA[] {
  const specific = LESSON_QUICK_QA[slug]?.[locale] ?? [];
  const shared = LESSON_QUICK_QA.default[locale];
  return [...specific, ...shared];
}
