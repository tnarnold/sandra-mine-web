# SandraMine Web (Astro)

Site oficial, memorial e curso interativo gamificado do [SandraMine](https://github.com/tnarnold/sandra-mine).

## Stack
- **Astro 5** (saída estática + rotas reais `/pt/` e `/en/` para SEO)
- **TypeScript puro (Vanilla TS)** nas ilhas interativas (motor SVG do curso, protocolo PoW `SM1`, Passaporte e Certificado)
- **Cloudflare Pages Functions** ([functions/api/pool-check.ts](functions/api/pool-check.ts)) para verificar shares/frota em `public-pool.io` e `solo.ckpool.org` sem bloqueio de CORS

## Desenvolvimento

```sh
bun install
bun run dev      # servidor local em http://localhost:4321
bun test         # testes unitários do protocolo SM1 e Passaporte
bun run build    # astro check + astro build (dist/)
```

Para definir o domínio de produção nas metatags `canonical` / `og:url`:

```sh
SITE_URL=https://seudominio.com bun run build
```
