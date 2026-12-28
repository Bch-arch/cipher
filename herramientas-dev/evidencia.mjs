// La prueba de CIPHER: busca repositorios públicos de seguridad en GitHub, lee su README y cuenta qué temas repiten.
// Uso: npm run evidencia            (unos 2 minutos: GitHub deja 10 búsquedas por minuto sin cuenta)
//      node herramientas-dev/evidencia.mjs lectura.json …   (usa lecturas ya guardadas)
import { readFileSync, writeFileSync } from 'node:fs';

const BUSQUEDAS = ['vibe coding security in:name,description,readme stars:>5', 'cursor rules security in:name,description stars:>5', 'claude security skill in:name,description stars:>10', 'topic:application-security stars:>150', 'topic:owasp stars:>120', 'security checklist in:name,description stars:>80', 'topic:web-security stars:>200', 'secure coding in:name,description stars:>40', 'prompt injection in:name,description stars:>120', 'supabase security in:name,description,readme stars:>30', 'topic:security-checklist'];
// Solo cuenta un repositorio si su nombre o su descripción dicen que trata de seguridad.
const SEGURIDAD = /security|seguridad|vulnerab|pen-?test|penetration|owasp|appsec|infosec|hacking|\bxss\b|\bcsrf\b|prompt.?injection|devsecops|\bwaf\b|bug.?bounty|hardening|secure cod|安全|漏洞/i;
// Se enlazan desde una web para principiantes: fuera los poco conocidos, los que saltan protecciones y los que no tratan de seguridad.
const MINIMO = 100, FUERA = /jail-?break(?!er)|破甲|game-security|roblox|polymarket|anti-?bot-detector|web2api|9router|awesome-(?:claude|codex)-(?:video|ppt|design)|\.config$|\.github$|\/-|^(?:calmrocks\/ai-engineer-notebooks|RUIYUN-ML\/SafeLLMPlayground|APIJSON\/APIJSON|spindriftpapilio\/icesky|DFKHelper\/token-goat|punit2911\/Hirepanel|get-zeked\/perplexity-super-skills|solanabr\/ai-kit|simota\/agent-skills|AlexZio00\/sovereign-skills|mcpware\/cross-code-organizer|khendzel\/skills-janitor|ZeeMaicee\/project-blueprint|bjgreenberg\/senior-engineering-partner|waybarrios\/opencode-power-pack|zhuyansen\/.*|smartworldarafath\/REA_Skill)$/i;
const TEMAS = {
  datos: /row[- ]level security|\brls\b|sql injection|sqli\b|parameteri[sz]ed quer|prepared statement|nosql injection|inyecci[oó]n sql/i,
  claves: /secrets? (?:scan|manag|detect|leak)|hard[- ]?coded (?:secret|cred|key|pass|api)|leaked (?:secret|cred|key)|api[- ]keys?|\.env\b|credential leak|expos(?:ed|ing) (?:secret|key|cred)/i,
  permisos: /authorization|access control|\bidor\b|\bbola\b|\brbac\b|privilege escalation|object reference|least privilege|mass assignment/i,
  cuentas: /authentication|password|session (?:manag|fix|hijack|token|cookie)|\bmfa\b|\b2fa\b|\bjwt\b|oauth|passkey|autenticaci/i,
  formularios: /\bxss\b|cross[- ]site scripting|input validation|saniti[sz]|\bcsrf\b|cross[- ]site request|output encoding|dompurify|\bssrf\b/i,
  pagos: /payment|stripe|webhook (?:sign|verif|secur)|\bpci\b|billing|business logic/i,
  limites: /rate[- ]limit|brute[- ]?force|captcha|denial of service|\bddos\b|throttl|credential stuffing|resource consumption/i,
  archivos: /file[- ]upload|path traversal|directory traversal|storage bucket|\bs3 bucket|zip slip|arbitrary file/i,
  ia: /prompt[- ]injection|jailbreak|\bllms?\b|excessive agency|\bmcp\b|ai agent|tool poisoning/i,
  paquetes: /supply[- ]chain|dependenc(?:y|ies) (?:scan|check|vuln|audit|confus|track)|vulnerable (?:dep|comp|pack)|\bsbom\b|lockfile|typosquat|slopsquat|\bsca\b|software composition|outdated comp/i,
  servidor: /security headers?|content[- ]security[- ]policy|\bcsp\b|\bhsts\b|\bcors\b|clickjack|x-frame-options|\btls\b|misconfigur|debug mode|error handling/i,
  copias: /\bback-?ups?\b|disaster recovery|ransomware|audit (?:log|trail)|security logging|logging and monitoring|\bsiem\b|incident response/i,
};
const cab = { 'User-Agent': 'readme-survey', Accept: 'application/vnd.github+json' }, espera = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function lee() {
  const todos = new Map();
  for (const [i, q] of BUSQUEDAS.entries()) {
    if (i && i % 9 === 0) await espera(61000);
    const r = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=100`, { headers: cab });
    if (!r.ok) throw new Error(`GitHub respondió ${r.status} a “${q}”`);
    for (const x of (await r.json()).items) if (!x.fork) todos.set(x.full_name, { id: x.full_name, estrellas: x.stargazers_count, archivado: x.archived, desc: x.description, rama: x.default_branch });
  }
  const cola = [...todos.values()];
  await Promise.all(Array.from({ length: 24 }, async () => {
    while (cola.length) {
      const r = cola.pop();
      for (const f of ['README.md', 'readme.md', 'Readme.md', 'README.rst', 'README.MD']) try {
        const h = await fetch(`https://raw.githubusercontent.com/${r.id}/${r.rama}/${f}`, { headers: cab, signal: AbortSignal.timeout(9000) });
        if (h.ok) { r.texto = await h.text(); break; }
      } catch { /* sin README legible: no cuenta */ }
    }
  }));
  return [...todos.values()];
}

const crudo = process.argv.length > 2 ? process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, 'utf8'))) : await lee();
const vistos = new Map(crudo.filter((r) => r.texto && !r.archivado).map((r) => [r.id, r])), ids = Object.keys(TEMAS);
const repos = [...vistos.values()].filter((r) => SEGURIDAD.test(`${r.id} ${r.desc ?? ''}`)).map((r) => { const t = `${r.id} ${r.desc ?? ''}\n${r.texto}`; return [r.id, r.estrellas, ids.flatMap((k, i) => TEMAS[k].test(t) ? [i] : [])]; })
  .filter(([id, est, t]) => t.length > 1 && est >= MINIMO && !FUERA.test(id)).sort((a, b) => b[1] - a[1]);
if (repos.length < 150) throw new Error(`Solo ${repos.length} repositorios: algo falló y no se guarda nada`);
const cuenta = Object.fromEntries(ids.map((k, i) => [k, repos.filter((r) => r[2].includes(i)).length]));
writeFileSync('data/evidencia.json', `{"fecha":"${new Date().toISOString().slice(0, 10)}","leidos":${vistos.size},"busquedas":${JSON.stringify(BUSQUEDAS)},\n"temas":${JSON.stringify(cuenta)},\n"repos":[\n${repos.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
console.log(`${repos.length} repositorios de ${vistos.size} leídos`, cuenta);
