#!/usr/bin/env node
// Ouvre le site en local : node outils/serveur.mjs --projet mon-site [--port 4681]
import { options, projet, servir } from './commun.mjs';
const o = options(), p = projet(o); let port = +(o.port ?? 4681), r;
for (let i = 0; i < 20 && !r; i++) r = await servir(p, port + i).catch((e) => { if (e.code !== 'EADDRINUSE') throw e; });
console.log(`Site ouvert sur ${r.adresse}`);
