require("fake-indexeddb/auto");

const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");

const root = join(__dirname, "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const syncSource = readFileSync(join(root, "sync.js"), "utf8");
const appSource = readFileSync(join(root, "app.js"), "utf8");
const migrationSource = readFileSync(join(root, "supabase", "testers_and_rechecks_migration.sql"), "utf8");
const schemaSource = readFileSync(join(root, "supabase", "schema.sql"), "utf8");

const DAY = 86400000;
const warsawDate = (ms) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date(ms));
const shortDate = (iso) => new Intl.DateTimeFormat("pl-PL", { dateStyle: "short" }).format(new Date(`${iso}T12:00:00`));
const ago = (days) => new Date(Date.now() - days * DAY).toISOString();
const today = warsawDate(Date.now());
const weekAgo = warsawDate(Date.now() - 7 * DAY);

function fixture() {
  const userId = "tester-worker";
  return {
    user: { id: userId, email: "worker@example.com" },
    profile: { id: userId, email: "worker@example.com", display_name: "Hubert", role: "worker" },
    state: {
      profiles: [],
      stores: [{ id: "store-1", name: "1000 Sklep testowy", retention_days: 14, recidivism_default_interval_days: 7, transaction_recheck_interval_days: 7 }],
      memberships: [{ user_id: userId, store_id: "store-1", status: "approved" }],
      categories: [], inventories: [], items: [], prices: [], sensitiveProducts: [], sensitiveChecks: [], recidivismEntries: [], recidivismChecks: [],
      catalog: [{ ean: "5900000000003", name: "Krem z katalogu", category_id: "c1" }],
      suspiciousTransactions: [
        { id: "tx-due", store_id: "store-1", entry_type: "application", reference_number: "2640005691995", receipt_date: null, created_at: ago(30), created_by_name: "Anna", checked_at: ago(20), checked_by_name: "Anna", last_checked_at: ago(10), last_checked_by_name: "Piotr" },
        { id: "tx-fresh", store_id: "store-1", entry_type: "application", reference_number: "APP-FRESH", receipt_date: null, created_at: ago(30), created_by_name: "Anna", checked_at: ago(0), checked_by_name: "Anna", last_checked_at: ago(0), last_checked_by_name: "Anna" },
        { id: "tx-stopped", store_id: "store-1", entry_type: "application", reference_number: "APP-STOP", receipt_date: null, created_at: ago(40), created_by_name: "Anna", checked_at: ago(30), checked_by_name: "Anna", last_checked_at: ago(30), recheck_stopped_at: ago(5), recheck_stopped_by_name: "Jan" },
      ],
      transactionChecks: [
        { id: "c1", transaction_id: "tx-due", checked_at: ago(20), checked_by_name: "Anna" },
        { id: "c2", transaction_id: "tx-due", checked_at: ago(10), checked_by_name: "Piotr" },
      ],
      testers: [
        { id: "t1", store_id: "store-1", ean: "111", name: "Krem A", created_at: ago(30), created_by_name: "Anna", removed_at: null },
        { id: "t2", store_id: "store-1", ean: "222", name: "Perfum B", created_at: ago(30), created_by_name: "Anna", removed_at: null },
        { id: "t3", store_id: "store-1", ean: "333", name: "Usunięty C", created_at: ago(30), created_by_name: "Anna", removed_at: ago(3) },
      ],
      testerChecks: [
        { id: "k1", tester_id: "t1", store_id: "store-1", check_date: weekAgo, status: "present", checked_at: ago(7), checked_by_name: "Anna" },
        { id: "k2", tester_id: "t1", store_id: "store-1", check_date: today, status: "missing", checked_at: ago(0), checked_by_name: "Hubert", archive_verified_at: null },
        { id: "k3", tester_id: "t2", store_id: "store-1", check_date: weekAgo, status: "present", checked_at: ago(7), checked_by_name: "Anna" },
      ],
    },
  };
}

function createApp() {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "http://localhost:8000/" });
  const { window } = dom;
  window.SPISOWNIK_CONFIG = {};
  window.indexedDB = globalThis.indexedDB;
  window.IDBKeyRange = globalThis.IDBKeyRange;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function close() { this.removeAttribute("open"); };
  window.eval(syncSource);
  window.__TESTERS_FIXTURE__ = fixture();
  window.eval(`${appSource}
    {
      const fixture = window.__TESTERS_FIXTURE__;
      user = fixture.user; profile = fixture.profile; state = fixture.state;
      activeStoreId = "store-1"; activeInventoryId = null; renderAll();
      window.__TESTERS_TEST__ = {
        transactionRecheckDue, testerArchiveWindow, applyLocalTesterCheck, renderTesters, renderReminders, resolveTesterEan,
        addDays, getState: () => state, setView: (view) => { activeView = view; renderWorkspace(); },
      };
    }
  `);
  return { dom, window, api: window.__TESTERS_TEST__ };
}

const text = (window, selector) => window.document.querySelector(selector).textContent;

describe("Transakcje — ponowne kontrole", () => {
  test("wyznacza wpisy do ponownej kontroli wg okresu sklepu i pomija wyłączone", () => {
    const { dom, api } = createApp();
    try {
      const [due, fresh, stopped] = api.getState().suspiciousTransactions;
      assert.equal(api.transactionRecheckDue(due), true);
      assert.equal(api.transactionRecheckDue(fresh), false);
      assert.equal(api.transactionRecheckDue(stopped), false);
      assert.equal(api.addDays("2026-12-28", 7), "2027-01-04");
    } finally { dom.window.close(); }
  });

  test("historia ma przycisk ponownej kontroli, listę kontroli i przypomnienie", () => {
    const { dom, window } = createApp();
    try {
      const history = window.document.querySelector("#transactionHistoryList");
      const first = history.firstElementChild;
      assert.match(first.textContent, /2640005691995/, "wpis po terminie jest na górze");
      assert.ok(first.classList.contains("transaction-due"));
      assert.match(first.textContent, /Kontrola 2: Piotr/);
      assert.match(first.textContent, /DO PONOWNEJ KONTROLI/);
      const labels = [...first.querySelectorAll("button")].map((button) => button.textContent);
      assert.deepEqual(labels, ["Sprawdzone ponownie", "Wyłącz przypomnienia"]);
      assert.match(history.textContent, /Przypomnienia wyłączone: Jan/);
      assert.equal(text(window, "#transactionRecheckStatus"), "Do ponownej kontroli: 1");
      assert.match(text(window, "#transactionRecheckReminderList"), /2640005691995/);
      assert.ok(!window.document.querySelector("#transactionRecheckReminderSection").classList.contains("hidden"));
    } finally { dom.window.close(); }
  });
});

describe("Testery", () => {
  test("pokazuje listę kontroli, poprzedni stan i braki do weryfikacji na archiwum", () => {
    const { dom, window, api } = createApp();
    try {
      api.setView("testers");
      assert.ok(!window.document.querySelector("#testersView").classList.contains("hidden"));
      assert.equal(text(window, "#testersTotalStat"), "2");
      assert.equal(text(window, "#testersUncheckedStat"), "1");
      assert.equal(text(window, "#testersArchiveStat"), "1");
      const list = window.document.querySelector("#testerList");
      assert.doesNotMatch(list.textContent, /Usunięty C/);
      assert.match(list.firstElementChild.textContent, /Perfum B/, "nieodhaczone dziś są na górze");
      assert.match(list.textContent, new RegExp(`Poprzednia kontrola: ${shortDate(weekAgo).replace(/\./g, "\\.")} · Jest`));
      const archive = text(window, "#testerArchiveList");
      assert.match(archive, /Krem A/);
      assert.match(archive, new RegExp(`Sprawdź nagrania: ${shortDate(weekAgo).replace(/\./g, "\\.")} – ${shortDate(today).replace(/\./g, "\\.")}`));
      assert.deepEqual({ ...api.testerArchiveWindow(api.getState().testerChecks[1]) }, { from: weekAgo, to: today, lastSeenPresent: true });
      assert.match(text(window, "#testerReminderList"), /Krem A/);
      assert.equal(text(window, "#reminderBadge"), "2");
    } finally { dom.window.close(); }
  });

  test("odhaczenie „Jest” po „Brak” zdejmuje tester z weryfikacji, a nowy „Brak” go dodaje", () => {
    const { dom, window, api } = createApp();
    try {
      const [t1, t2] = api.getState().testers;
      api.applyLocalTesterCheck(t1, "present", "k2"); api.renderTesters(); api.renderReminders();
      assert.equal(text(window, "#testersArchiveStat"), "0");
      api.applyLocalTesterCheck(t2, "missing", "k4"); api.renderTesters();
      assert.equal(text(window, "#testersUncheckedStat"), "0");
      assert.match(text(window, "#testerArchiveList"), /Perfum B/);
      assert.equal(api.getState().testerChecks.filter((check) => check.check_date === today).length, 2);
    } finally { dom.window.close(); }
  });

  test("uzupełnia nazwę z katalogu i ostrzega o duplikacie EAN", () => {
    const { dom, window, api } = createApp();
    try {
      window.document.querySelector("#testerEan").value = "5900000000003";
      api.resolveTesterEan();
      assert.equal(window.document.querySelector("#testerName").value, "Krem z katalogu");
      window.document.querySelector("#testerEan").value = "111";
      api.resolveTesterEan();
      assert.match(text(window, "#testerLookupStatus"), /już na liście: Krem A/);
    } finally { dom.window.close(); }
  });

  test("migracja i schemat zawierają tabele, RLS i RPC", () => {
    for (const source of [migrationSource, schemaSource]) {
      for (const fragment of [
        "create table if not exists public.testers",
        "create table if not exists public.tester_checks",
        "create table if not exists public.suspicious_transaction_checks",
        "create policy testers_member_read",
        "create policy suspicious_transaction_checks_member_read",
        "public.recheck_suspicious_transaction",
        "public.stop_suspicious_transaction_rechecks",
        "public.set_tester_check",
        "public.verify_tester_archive",
        "update_store_settings(uuid, text, integer, integer, integer)",
      ]) assert.ok(source.includes(fragment), fragment);
    }
  });
});
