#!/usr/bin/env node
/**
 * Migrează datele programului liturgic din text liber românesc („24 ianuarie”)
 * în format ISO („2026-01-24”), direct în documentul Sanity „program-liturgic”.
 *
 * Rulare (dry-run, nu scrie nimic):
 *   SANITY_WRITE_TOKEN=xxx node scripts/migrate-program-dates.mjs --year=2026
 *
 * Aplică modificările:
 *   SANITY_WRITE_TOKEN=xxx node scripts/migrate-program-dates.mjs --year=2026 --write
 *
 * Note:
 *  - --year este anul de referință pentru PRIMA zi. Dacă luna scade de la o zi
 *    la alta (ex. decembrie → ianuarie), anul se incrementează automat.
 *  - Datele deja în format ISO sunt lăsate neschimbate.
 *  - Datele care nu pot fi interpretate sunt raportate și lăsate neschimbate.
 */
import { createClient } from "@sanity/client";

const PROGRAM_DOC_ID = "program-liturgic";

const RO_MONTHS = {
  ianuarie: 1, februarie: 2, martie: 3, aprilie: 4, mai: 5, iunie: 6,
  iulie: 7, august: 8, septembrie: 9, octombrie: 10, noiembrie: 11, decembrie: 12,
};

const args = process.argv.slice(2);
const write = args.includes("--write");
const yearArg = args.find((a) => a.startsWith("--year="));
const baseYear = yearArg ? Number(yearArg.split("=")[1]) : new Date().getFullYear();

if (!Number.isInteger(baseYear)) {
  console.error(`An de referință invalid: ${yearArg}`);
  process.exit(1);
}

const token = process.env.SANITY_WRITE_TOKEN;
if (!token) {
  console.error("Lipsește SANITY_WRITE_TOKEN (necesar pentru scriere).");
  process.exit(1);
}

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || "2pm9yycs",
  dataset: process.env.SANITY_DATASET || "programari",
  apiVersion: process.env.SANITY_API_VERSION || "2025-01-01",
  token,
  useCdn: false,
});

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const RO = /^\s*(\d{1,2})\s+([a-zăâîșțĂÂÎȘȚ]+)\s*$/;

function toIso(value, year, prevMonth) {
  if (typeof value !== "string") return { iso: value, year, month: prevMonth, changed: false };
  if (ISO.test(value.trim())) {
    const m = Number(value.trim().slice(5, 7));
    return { iso: value.trim(), year, month: m, changed: false };
  }
  const m = RO.exec(value);
  if (!m) return { iso: value, year, month: prevMonth, changed: false, failed: true };
  const day = Number(m[1]);
  const month = RO_MONTHS[m[2].toLowerCase()];
  if (!month) return { iso: value, year, month: prevMonth, changed: false, failed: true };
  let y = year;
  if (prevMonth != null && month < prevMonth) y += 1; // a trecut în anul următor
  const iso = `${String(y).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { iso, year: y, month, changed: iso !== value };
}

async function main() {
  const doc = await client.getDocument(PROGRAM_DOC_ID);
  if (!doc) {
    console.error(`Documentul „${PROGRAM_DOC_ID}” nu există în Sanity.`);
    process.exit(1);
  }
  const days = Array.isArray(doc.days) ? doc.days : [];
  if (days.length === 0) {
    console.log("Documentul nu are zile; nimic de migrat.");
    return;
  }

  let year = baseYear;
  let prevMonth = null;
  let changes = 0;
  let failures = 0;

  const newDays = days.map((day) => {
    const res = toIso(day?.data, year, prevMonth);
    year = res.year;
    prevMonth = res.month;
    if (res.failed) {
      failures += 1;
      console.warn(`  ⚠  nu pot interpreta: ${JSON.stringify(day?.data)} (zi ${day?.dayKey ?? "?"})`);
    } else if (res.changed) {
      changes += 1;
      console.log(`  ${String(day?.dayKey ?? "?").padEnd(10)} ${JSON.stringify(day?.data)} → ${res.iso}`);
    } else {
      console.log(`  ${String(day?.dayKey ?? "?").padEnd(10)} ${JSON.stringify(day?.data)} (neschimbat)`);
    }
    return { ...day, data: res.iso };
  });

  console.log(`\n${changes} de schimbat, ${failures} neinterpretabile, din ${days.length} zile.`);

  if (!write) {
    console.log("\nDry-run — nu s-a scris nimic. Adaugă --write pentru a aplica.");
    return;
  }
  if (failures > 0) {
    console.error("\nOprit: există date neinterpretabile. Corectează-le întâi în Sanity.");
    process.exit(1);
  }
  await client.patch(PROGRAM_DOC_ID).set({ days: newDays }).commit();
  console.log("\n✓ Scris în Sanity.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
