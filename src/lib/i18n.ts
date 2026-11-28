export type Locale = "pt" | "en";

export function isPt(locale: Locale): boolean {
  return locale === "pt";
}

export function htmlLang(locale: Locale): string {
  return locale === "pt" ? "pt-BR" : "en";
}

export function courseLang(locale: Locale): "pt-BR" | "en" {
  return locale === "pt" ? "pt-BR" : "en";
}

/** Normalized base prefix: "" for root "/", or "/sandra-mine-web" for subpath deploys. */
export function basePrefix(): string {
  const b = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return b === "/" ? "" : b;
}

/** Prefixes a root-relative path with Astro's configured BASE_URL. */
export function url(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${basePrefix()}${clean}`;
}

export function paths(locale: Locale) {
  return {
    home: url(`/${locale}/`),
    sandra: url(`/${locale}/sandra/`),
    course: url(locale === "pt" ? "/pt/curso/" : "/en/course/"),
    lesson: (slug: string) => url(locale === "pt" ? `/pt/curso/${slug}/` : `/en/course/${slug}/`),
    certificate: url(locale === "pt" ? "/pt/curso/certificado/" : "/en/course/certificate/"),
    manual:
      locale === "pt"
        ? "https://github.com/tnarnold/sandra-mine/blob/main/docs/MANUAL.pt-BR.md"
        : "https://github.com/tnarnold/sandra-mine/blob/main/docs/MANUAL.md",
  };
}

export function alternatePath(pathname: string, target: Locale): string {
  const bp = basePrefix();
  let rel = pathname;
  if (bp && rel.startsWith(bp)) {
    rel = rel.slice(bp.length) || "/";
  }
  const normalized = rel.replace(/\/+$/, "") || "/";
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length === 0) return url(`/${target}/`);

  const rest = parts[0] === "pt" || parts[0] === "en" ? parts.slice(1) : parts;
  if (rest.length === 0) return url(`/${target}/`);

  if (rest[0] === "curso" || rest[0] === "course") {
    const courseBase = target === "pt" ? "curso" : "course";
    if (rest.length === 1) return url(`/${target}/${courseBase}/`);
    if (rest[1] === "certificado" || rest[1] === "certificate") {
      return url(`/${target}/${courseBase}/${target === "pt" ? "certificado" : "certificate"}/`);
    }
    return url(`/${target}/${courseBase}/${rest.slice(1).join("/")}/`);
  }

  return url(`/${target}/${rest.join("/")}/`);
}
