const LEGACY_KEY = "spisownik-state-v2";
const MIGRATION_KEY = "spisownik-migrated-v1";
const THEME_KEY = "spisownik-theme";
const $ = (selector) => document.querySelector(selector);
const config = window.SPISOWNIK_CONFIG || {};
const configured = Boolean(config.supabaseUrl && config.supabaseAnonKey);
const db = configured ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey) : null;

const el = {
  authView: $("#authView"), appView: $("#appView"), authForm: $("#authForm"), authTitle: $("#authTitle"), authSubmit: $("#authSubmit"),
  authModeButton: $("#authModeButton"), forgotPasswordButton: $("#forgotPasswordButton"), authBackButton: $("#authBackButton"), authError: $("#authError"), authMessage: $("#authMessage"),
  displayNameField: $("#displayNameField"), displayName: $("#displayName"), emailField: $("#emailField"), email: $("#email"), passwordField: $("#passwordField"), password: $("#password"),
  newPasswordField: $("#newPasswordField"), newPassword: $("#newPassword"), confirmPasswordField: $("#confirmPasswordField"), confirmPassword: $("#confirmPassword"),
  configWarning: $("#configWarning"), settingsButton: $("#settingsButton"),
  adminButton: $("#adminButton"), remindersButton: $("#remindersButton"), reminderBadge: $("#reminderBadge"), settingsDialog: $("#settingsDialog"),
  adminDialog: $("#adminDialog"), remindersDialog: $("#remindersDialog"), storeSelect: $("#storeSelect"), storeSearch: $("#storeSearch"), sessionName: $("#sessionName"),
  savedStatus: $("#savedStatus"), syncButton: $("#syncButton"), offlineBanner: $("#offlineBanner"), noStoresState: $("#noStoresState"), noStoresTitle: $("#noStoresTitle"), noStoresDescription: $("#noStoresDescription"), openStoreRequestsButton: $("#openStoreRequestsButton"), storeRequestsSection: $("#storeRequestsSection"), storeRequestsCount: $("#storeRequestsCount"), storeRequestSearch: $("#storeRequestSearch"), storeRequestList: $("#storeRequestList"), storeRequestEmpty: $("#storeRequestEmpty"), inventoryView: $("#inventoryView"),
  itemsStat: $("#itemsStat"), quantityStat: $("#quantityStat"), valueStat: $("#valueStat"), productForm: $("#productForm"),
  editingId: $("#editingId"), ean: $("#ean"), name: $("#name"), category: $("#category"), quantity: $("#quantity"), price: $("#price"),
  formError: $("#formError"), submitButton: $("#submitButton"), cancelEditButton: $("#cancelEditButton"), formTitle: $("#formTitle"),
  lookupStatus: $("#lookupStatus"), searchInput: $("#searchInput"), categoryFilter: $("#categoryFilter"), sortSelect: $("#sortSelect"),
  productList: $("#productList"), productTemplate: $("#productTemplate"), emptyState: $("#emptyState"), storeSettings: $("#storeSettings"),
  sessionSettings: $("#sessionSettings"), archiveSettings: $("#archiveSettings"), profileSummary: $("#profileSummary"),
  reminderList: $("#reminderList"), adminStoreList: $("#adminStoreList"), adminEmployeeSelect: $("#adminEmployeeSelect"),
  adminMembershipStore: $("#adminMembershipStore"), adminMembershipList: $("#adminMembershipList"), adminPendingRequestList: $("#adminPendingRequestList"), adminPendingRequestEmpty: $("#adminPendingRequestEmpty"), adminCategoryName: $("#adminCategoryName"),
  adminCategoryList: $("#adminCategoryList"), adminRetentionList: $("#adminRetentionList"), adminRetentionSummary: $("#adminRetentionSummary"), adminRetentionEmpty: $("#adminRetentionEmpty"),
  adminTabs: $("#adminTabs"), adminStoresCount: $("#adminStoresCount"), adminEmployeesCount: $("#adminEmployeesCount"), adminPendingCount: $("#adminPendingCount"), adminCategoriesCount: $("#adminCategoriesCount"), adminSensitiveCount: $("#adminSensitiveCount"), adminAuditCount: $("#adminAuditCount"), adminStoresSummary: $("#adminStoresSummary"), adminMembershipSummary: $("#adminMembershipSummary"), adminPendingSummary: $("#adminPendingSummary"), adminCategoriesSummary: $("#adminCategoriesSummary"), adminSensitiveSummary: $("#adminSensitiveSummary"), adminAuditList: $("#adminAuditList"), adminAuditEmpty: $("#adminAuditEmpty"), adminAuditStatus: $("#adminAuditStatus"), adminAuditRefreshButton: $("#adminAuditRefreshButton"), adminRetentionRefreshButton: $("#adminRetentionRefreshButton"),
  adminDeletedDataList: $("#adminDeletedDataList"), adminDeletedDataEmpty: $("#adminDeletedDataEmpty"), adminDeletedDataStatus: $("#adminDeletedDataStatus"),
  storeSettingsSearch: $("#storeSettingsSearch"), adminStoreSearch: $("#adminStoreSearch"), addPanel: $("#addPanel"), archiveBanner: $("#archiveBanner"),
  archiveStatus: $("#archiveStatus"), restoreArchiveButton: $("#restoreArchiveButton"), deleteArchiveButton: $("#deleteArchiveButton"), finishSessionButton: $("#finishSessionButton"),
  newSessionButton: $("#newSessionButton"), cancelSessionButton: $("#cancelSessionButton"), undoLastItemButton: $("#undoLastItemButton"),
  shortagesSummaryButton: $("#shortagesSummaryButton"), shortagesSummaryDialog: $("#shortagesSummaryDialog"), shortagesStoreName: $("#shortagesStoreName"),
  shortagesSort: $("#shortagesSort"), shortagesTableBody: $("#shortagesTableBody"), shortagesEmptyState: $("#shortagesEmptyState"),
  shortagesPositionsStat: $("#shortagesPositionsStat"), shortagesQuantityStat: $("#shortagesQuantityStat"), shortagesValueStat: $("#shortagesValueStat"),
  toast: $("#toast"), scannerDialog: $("#scannerDialog"), scannerVideo: $("#scannerVideo"), scannerMessage: $("#scannerMessage"),
  inventoryTabButton: $("#inventoryTabButton"), sensitiveTabButton: $("#sensitiveTabButton"), sensitiveView: $("#sensitiveView"),
  sensitiveCheckForm: $("#sensitiveCheckForm"), sensitiveEan: $("#sensitiveEan"), sensitiveQuantity: $("#sensitiveQuantity"),
  sensitiveFormError: $("#sensitiveFormError"), sensitiveProductList: $("#sensitiveProductList"), sensitiveProgress: $("#sensitiveProgress"),
  sensitiveEmptyState: $("#sensitiveEmptyState"), sensitiveAdminForm: $("#sensitiveAdminForm"), sensitiveAdminList: $("#sensitiveAdminList"),
  sensitiveAdminEditingId: $("#sensitiveAdminEditingId"), sensitiveAdminEan: $("#sensitiveAdminEan"), sensitiveAdminName: $("#sensitiveAdminName"),
  sensitiveAdminImage: $("#sensitiveAdminImage"), sensitiveRemoveImage: $("#sensitiveRemoveImage"), sensitiveRemoveImageLabel: $("#sensitiveRemoveImageLabel"),
  sensitiveAdminSubmit: $("#sensitiveAdminSubmit"), sensitiveAdminCancel: $("#sensitiveAdminCancel"), sensitiveAdminError: $("#sensitiveAdminError"),
  transactionsTabButton: $("#transactionsTabButton"), transactionsView: $("#transactionsView"), transactionForm: $("#transactionForm"),
  transactionEditingId: $("#transactionEditingId"), transactionEditingStoreId: $("#transactionEditingStoreId"), transactionType: $("#transactionType"), transactionNumber: $("#transactionNumber"), transactionNumberField: $("#transactionNumberField"),
  transactionApplicationStoresField: $("#transactionApplicationStoresField"), transactionSelectedStoresCount: $("#transactionSelectedStoresCount"), transactionStoreCheckboxes: $("#transactionStoreCheckboxes"),
  transactionReceiptRowsField: $("#transactionReceiptRowsField"), transactionReceiptRows: $("#transactionReceiptRows"), transactionAddReceiptRow: $("#transactionAddReceiptRow"),
  transactionNote: $("#transactionNote"), transactionFormTitle: $("#transactionFormTitle"), transactionSubmitButton: $("#transactionSubmitButton"),
  transactionCancelEdit: $("#transactionCancelEdit"), transactionFormError: $("#transactionFormError"),
  transactionEligibleStat: $("#transactionEligibleStat"), transactionPendingStat: $("#transactionPendingStat"),
  transactionCheckedStat: $("#transactionCheckedStat"), transactionThresholdStatus: $("#transactionThresholdStatus"),
  transactionPendingList: $("#transactionPendingList"), transactionHistoryList: $("#transactionHistoryList"),
  transactionPendingEmpty: $("#transactionPendingEmpty"), transactionHistoryEmpty: $("#transactionHistoryEmpty"),
  inventoryReminderSection: $("#inventoryReminderSection"), transactionReminderSection: $("#transactionReminderSection"),
  transactionReminderText: $("#transactionReminderText"), transactionReminderList: $("#transactionReminderList"),
  recidivismTabButton: $("#recidivismTabButton"), recidivismView: $("#recidivismView"), recidivismForm: $("#recidivismForm"),
  recidivismEditingId: $("#recidivismEditingId"), recidivismEditingStoreId: $("#recidivismEditingStoreId"), recidivismType: $("#recidivismType"), recidivismNumber: $("#recidivismNumber"), recidivismNumberField: $("#recidivismNumberField"),
  recidivismApplicationStoresField: $("#recidivismApplicationStoresField"), recidivismSelectedStoresCount: $("#recidivismSelectedStoresCount"), recidivismStoreCheckboxes: $("#recidivismStoreCheckboxes"), recidivismApplicationInterval: $("#recidivismApplicationInterval"), recidivismApplicationCustomInterval: $("#recidivismApplicationCustomInterval"),
  recidivismReceiptRowsField: $("#recidivismReceiptRowsField"), recidivismReceiptRows: $("#recidivismReceiptRows"), recidivismAddReceiptRow: $("#recidivismAddReceiptRow"), recidivismNote: $("#recidivismNote"),
  recidivismFormTitle: $("#recidivismFormTitle"), recidivismSubmitButton: $("#recidivismSubmitButton"), recidivismCancelEdit: $("#recidivismCancelEdit"), recidivismFormError: $("#recidivismFormError"),
  recidivismDueStat: $("#recidivismDueStat"), recidivismActiveStat: $("#recidivismActiveStat"), recidivismClosedStat: $("#recidivismClosedStat"), recidivismDueStatus: $("#recidivismDueStatus"), recidivismActiveList: $("#recidivismActiveList"), recidivismClosedList: $("#recidivismClosedList"), recidivismActiveEmpty: $("#recidivismActiveEmpty"), recidivismClosedEmpty: $("#recidivismClosedEmpty"),
  recidivismReminderSection: $("#recidivismReminderSection"), recidivismReminderText: $("#recidivismReminderText"), recidivismReminderList: $("#recidivismReminderList"),
  transactionRecheckStatus: $("#transactionRecheckStatus"), transactionRecheckNote: $("#transactionRecheckNote"),
  transactionRecheckReminderSection: $("#transactionRecheckReminderSection"), transactionRecheckReminderText: $("#transactionRecheckReminderText"), transactionRecheckReminderList: $("#transactionRecheckReminderList"),
  testersTabButton: $("#testersTabButton"), testersView: $("#testersView"), testerForm: $("#testerForm"), testerEditingId: $("#testerEditingId"),
  testerEan: $("#testerEan"), testerName: $("#testerName"), testerLookupStatus: $("#testerLookupStatus"), testerScanButton: $("#testerScanButton"),
  testerFormTitle: $("#testerFormTitle"), testerSubmitButton: $("#testerSubmitButton"), testerCancelEdit: $("#testerCancelEdit"), testerFormError: $("#testerFormError"),
  testersUncheckedStat: $("#testersUncheckedStat"), testersTotalStat: $("#testersTotalStat"), testersArchiveStat: $("#testersArchiveStat"), testersProgress: $("#testersProgress"),
  testerSearch: $("#testerSearch"), testerList: $("#testerList"), testerListEmpty: $("#testerListEmpty"),
  testerArchiveList: $("#testerArchiveList"), testerArchiveEmpty: $("#testerArchiveEmpty"), testerArchiveHistoryList: $("#testerArchiveHistoryList"), testerArchiveHistoryEmpty: $("#testerArchiveHistoryEmpty"),
  testerReminderSection: $("#testerReminderSection"), testerReminderText: $("#testerReminderText"), testerReminderList: $("#testerReminderList"),
  noRemindersText: $("#noRemindersText"),
  destructiveActionDialog: $("#destructiveActionDialog"), destructiveActionTitle: $("#destructiveActionTitle"), destructiveActionNotice: $("#destructiveActionNotice"), destructiveActionSummary: $("#destructiveActionSummary"),
  destructiveActionStoreNameField: $("#destructiveActionStoreNameField"), destructiveActionStoreName: $("#destructiveActionStoreName"), destructiveActionReason: $("#destructiveActionReason"),
  destructiveActionReasonDetailField: $("#destructiveActionReasonDetail"), destructiveActionReasonDetail: $("#destructiveActionReasonDetailInput"),
  destructiveActionConfirm: $("#destructiveActionConfirm"), destructiveActionCancel: $("#destructiveActionCancel"),
};

let authMode = "signin";
let passwordRecoveryActive = new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
let user = null;
let profile = null;
let state = window.SpisownikSync.emptyState();
let activeStoreId = null;
let activeInventoryId = null;
let toastTimer = null;
let scannerControls = null;
let scheduledAuthKey = null;
let activeView = "inventories";
let expiredInventories = [];
let adminActiveTab = "stores";
let adminRetentionAudit = [];
let auditLog = [];
let deletedData = [];
let adminAuditError = "";

const syncEngine = window.SpisownikSync.createSyncEngine({
  db,
  getUserId: () => user?.id,
  getSnapshotPayload: () => ({ profile, state }),
  online,
  onStatusChange: renderSyncStatus,
  onDiscard: (discarded) => showToast(`Odrzucono ${discarded.length} nieaktualnych zmian archiwalnego spisu.`),
  onSyncError: (error) => report(error, "Nie udało się zsynchronizować zmian."),
  onSyncComplete: loadData,
});

function isAdmin() { return profile?.role === "admin"; }
function online() { return navigator.onLine && configured; }
function approvedStoreIds() {
  return new Set(isAdmin() ? state.stores.filter((store) => !store.deleted_at).map((store) => store.id) : state.memberships.filter((membership) => membership.status === "approved").map((membership) => membership.store_id));
}
function membershipForStore(storeId) {
  return state.memberships.find((membership) => membership.store_id === storeId && membership.user_id === user?.id);
}
function activeInventory() { return state.inventories.find((x) => x.id === activeInventoryId); }
function activeItems() { return state.items.filter((x) => x.inventory_id === activeInventoryId); }
function canEditInventory(inventory = activeInventory()) { return Boolean(inventory && (inventory.status === "active" || (inventory.status === "archived" && isAdmin()))); }
function categoryName(id) { return state.categories.find((x) => x.id === id)?.name || "Inne"; }
function storeName(id) { return state.stores.find((x) => x.id === id)?.name || "Nieznany sklep"; }
function storeNumber(name) { return Number(String(name).match(/^\s*(\d+)/)?.[1] || Number.MAX_SAFE_INTEGER); }
function compareStores(a, b) { return storeNumber(a.name) - storeNumber(b.name) || a.name.localeCompare(b.name, "pl", { numeric: true }); }
function storeMatches(store, value) { return store.name.toLocaleLowerCase("pl").includes(value.trim().toLocaleLowerCase("pl")); }
const ARCHIVE_BUFFER_DAYS = 14;
function archiveDeadline(inventory) {
  const store = state.stores.find((x) => x.id === inventory.store_id);
  const retentionDays = store?.retention_days ?? inventory.retention_days ?? 0;
  return new Date(new Date(inventory.archived_at).getTime() + (retentionDays + ARCHIVE_BUFFER_DAYS) * 86400000);
}
function archiveRetentionInfo(inventory) {
  const store = state.stores.find((x) => x.id === inventory.store_id);
  const retentionDays = store?.retention_days ?? inventory.retention_days ?? 0;
  const deadline = archiveDeadline(inventory);
  return { store, retentionDays, deadline, expired: deadline <= new Date() };
}
function missingFlags(inventoryId) { return state.items.filter((x) => x.inventory_id === inventoryId && !x.flag_assigned).length; }
function activeStoreTransactions() { return state.suspiciousTransactions.filter((item) => item.store_id === activeStoreId); }
function transactionIsEligible(item) { return !item.checked_at && (item.entry_type === "application" || item.receipt_date < localDate()); }
function eligibleTransactions() { return activeStoreTransactions().filter(transactionIsEligible); }
function allRecidivismEntries() { return state.recidivismEntries || []; }
function allRecidivismChecks() { return state.recidivismChecks || []; }
function activeStoreRecidivism() { return allRecidivismEntries().filter((item) => item.store_id === activeStoreId); }
function recidivismIsDue(item) { return !item.closed_at && item.next_check_date <= localDate(); }
function dueRecidivismEntries() { return allRecidivismEntries().filter(recidivismIsDue); }
function recidivismInterval(item) {
  const store = state.stores.find((candidate) => candidate.id === item.store_id);
  return item.interval_override_days || store?.recidivism_default_interval_days || Math.min(7, store?.retention_days || 7);
}
function recidivismChecksFor(entryId) {
  return allRecidivismChecks().filter((check) => check.entry_id === entryId).sort((a, b) => new Date(b.checked_at) - new Date(a.checked_at));
}
function warsawDate(value) { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date(value)); }
function addDays(isoDate, days) {
  const [year, month, day] = String(isoDate).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}
function daysBetween(fromIso, toIso) { return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000); }
function shortDate(isoDate) { return date(`${isoDate}T12:00:00`); }
function transactionRecheckInterval(item) {
  const store = state.stores.find((candidate) => candidate.id === item.store_id);
  return store?.transaction_recheck_interval_days || 30;
}
function transactionChecksFor(transactionId) {
  return (state.transactionChecks || []).filter((check) => check.transaction_id === transactionId).sort((a, b) => new Date(b.checked_at) - new Date(a.checked_at));
}
function transactionLastCheckedAt(item) { return item.last_checked_at || transactionChecksFor(item.id)[0]?.checked_at || item.checked_at; }
function transactionNextRecheckDate(item) {
  const last = transactionLastCheckedAt(item);
  return last ? addDays(warsawDate(last), transactionRecheckInterval(item)) : null;
}
function transactionRecheckDue(item, today = localDate()) {
  return Boolean(item.checked_at && !item.recheck_stopped_at && transactionNextRecheckDate(item) <= today);
}
function dueTransactionRechecks() { return activeStoreTransactions().filter((item) => transactionRecheckDue(item)); }
function testerChecksFor(testerId) {
  return (state.testerChecks || []).filter((check) => check.tester_id === testerId).sort((a, b) => String(b.check_date).localeCompare(String(a.check_date)));
}
function activeStoreTesters() { return (state.testers || []).filter((tester) => tester.store_id === activeStoreId && !tester.removed_at); }
function testerById(id) { return (state.testers || []).find((tester) => tester.id === id); }
function testerTodayCheck(tester, today = localDate()) { return testerChecksFor(tester.id).find((check) => check.check_date === today) || null; }
function testerPreviousCheck(tester, today = localDate()) { return testerChecksFor(tester.id).find((check) => check.check_date < today) || null; }
function testerArchiveWindow(check) {
  const lastPresent = testerChecksFor(check.tester_id).find((candidate) => candidate.status === "present" && candidate.check_date < check.check_date);
  const tester = testerById(check.tester_id);
  const from = lastPresent?.check_date || (tester ? warsawDate(tester.created_at) : check.check_date);
  return { from, to: check.check_date, lastSeenPresent: Boolean(lastPresent) };
}
function pendingTesterArchiveChecks(storeId = activeStoreId) {
  return (state.testerChecks || []).filter((check) => check.store_id === storeId && check.status === "missing" && !check.archive_verified_at)
    .sort((a, b) => String(a.check_date).localeCompare(String(b.check_date)));
}
function money(value) { return new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(Number(value) || 0); }
function date(value) { return new Intl.DateTimeFormat("pl-PL", { dateStyle: "short" }).format(new Date(value)); }
function dateTime(value) { return new Intl.DateTimeFormat("pl-PL", { dateStyle: "short", timeStyle: "short" }).format(new Date(value)); }
function defaultInventoryName() { return `Spis ${new Intl.DateTimeFormat("pl-PL", { dateStyle: "short" }).format(new Date())}`; }
function localDate() { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date()); }
function showToast(message) { clearTimeout(toastTimer); el.toast.textContent = message; el.toast.classList.add("visible"); toastTimer = setTimeout(() => el.toast.classList.remove("visible"), 3000); }
function report(error, fallback = "Nie udało się wykonać operacji.") { console.error(error); showToast(error?.message || fallback); }
function requireOnline() { if (online()) return true; showToast("Ta operacja wymaga połączenia z internetem."); return false; }
function now() { return new Date().toISOString(); }
function unverifiedArchiveRows(storeId = activeStoreId) {
  const archived = new Map(state.inventories
    .filter((inventory) => inventory.store_id === storeId && inventory.status === "archived")
    .map((inventory) => [inventory.id, inventory]));
  return state.items
    .filter((item) => item.verified !== true && archived.has(item.inventory_id))
    .map((item) => {
      const inventory = archived.get(item.inventory_id);
      return {
        ...item,
        inventory_name: inventory.name,
        archived_at: inventory.archived_at,
        total: Number(item.quantity) * Number(item.price),
      };
    });
}
function summaryTieBreak(a, b) {
  return new Date(a.archived_at).getTime() - new Date(b.archived_at).getTime()
    || String(a.name).localeCompare(String(b.name), "pl")
    || String(a.id).localeCompare(String(b.id), "pl");
}
function sortUnverifiedArchiveRows(rows, sort = "date-asc") {
  const primary = {
    "date-asc": (a, b) => new Date(a.archived_at).getTime() - new Date(b.archived_at).getTime(),
    "date-desc": (a, b) => new Date(b.archived_at).getTime() - new Date(a.archived_at).getTime(),
    "value-asc": (a, b) => a.total - b.total,
    "value-desc": (a, b) => b.total - a.total,
    "unit-asc": (a, b) => Number(a.price) - Number(b.price),
    "unit-desc": (a, b) => Number(b.price) - Number(a.price),
  }[sort] || ((a, b) => new Date(a.archived_at).getTime() - new Date(b.archived_at).getTime());
  return [...rows].sort((a, b) => primary(a, b) || summaryTieBreak(a, b));
}
function summarizeUnverifiedArchiveRows(rows) {
  return {
    positions: rows.length,
    quantity: rows.reduce((sum, item) => sum + Number(item.quantity), 0),
    value: rows.reduce((sum, item) => sum + Number(item.total), 0),
  };
}
function sensitiveImageUrl(path) {
  if (!path || !db) return "";
  return db.storage.from("sensitive-product-images").getPublicUrl(path).data.publicUrl;
}

function renderSyncStatus() {
  if (!user) return;
  el.syncButton.classList.toggle("hidden", !syncEngine.syncError && !syncEngine.pendingCount);
  el.syncButton.disabled = syncEngine.syncing || !online();
  if (syncEngine.syncing) el.savedStatus.textContent = `Synchronizacja… (${syncEngine.pendingCount})`;
  else if (syncEngine.syncError) el.savedStatus.textContent = `Błąd synchronizacji · ${syncEngine.pendingCount} oczekuje`;
  else if (syncEngine.pendingCount) el.savedStatus.textContent = `${syncEngine.pendingCount} zmian oczekuje na synchronizację`;
  else if (!online()) el.savedStatus.textContent = "Praca offline · wszystkie lokalne zmiany zapisane";
}

async function query(table, select = "*", filters = []) {
  let request = db.from(table).select(select);
  for (const [method, column, value] of filters) request = request[method](column, value);
  const { data, error } = await request;
  if (error) throw error;
  return data || [];
}

// Tabele z testers_and_rechecks_migration.sql: brak migracji nie może blokować reszty aplikacji.
async function optionalQuery(table, filters = []) {
  try { return await query(table, "*", filters); } catch (error) { console.warn(`Pominięto tabelę ${table}:`, error); return []; }
}

async function loadAdminAudit(silent = false) {
  if (!isAdmin() || !online()) {
    if (!isAdmin()) { adminRetentionAudit = []; auditLog = []; deletedData = []; }
    return;
  }
  try {
    const [auditResult, deletedResult] = await Promise.all([
      db.from("audit_log").select("*").order("occurred_at", { ascending: false }),
      db.rpc("list_deleted_data"),
    ]);
    if (auditResult.error) throw auditResult.error;
    if (deletedResult.error) throw deletedResult.error;
    auditLog = auditResult.data || [];
    deletedData = deletedResult.data || [];
    adminRetentionAudit = [];
    adminAuditError = "";
  } catch (error) {
    adminRetentionAudit = []; auditLog = []; deletedData = [];
    adminAuditError = "Nie udało się pobrać historii audytu.";
    if (!silent) report(error, adminAuditError);
  }
  renderAdmin();
}

async function loadData() {
  if (!user) return;
  if (!online()) {
    adminRetentionAudit = []; auditLog = []; deletedData = [];
    adminAuditError = "";
    const cached = await syncEngine.readSnapshot(user.id);
    if (cached) { state = { ...window.SpisownikSync.emptyState(), ...cached.state }; profile = cached.profile; }
    chooseActive();
    await syncEngine.refreshPendingCount();
    renderAll();
    return;
  }
  try {
    const [profiles, stores, memberships, categories, inventories, catalog, sensitiveProducts] = await Promise.all([
      query("profiles", "*", [["eq", "id", user.id]]), query("stores"), query("store_memberships"),
      query("categories", "*"), query("inventories", "*"), query("catalog_products", "*"), query("sensitive_products", "*"),
    ]);
    profile = profiles[0];
    if (!profile) throw new Error("Nie znaleziono profilu użytkownika. Sprawdź migrację Supabase.");
    if (!isAdmin()) {
      expiredInventories = [];
      adminRetentionAudit = []; auditLog = []; deletedData = [];
      adminAuditError = "";
    }
    state = { ...window.SpisownikSync.emptyState(), stores, memberships, categories, inventories, catalog, sensitiveProducts };
    const inventoryIds = inventories.map((x) => x.id);
    const storeIds = [...approvedStoreIds()];
    const extra = await Promise.all([
      inventoryIds.length ? query("inventory_items", "*", [["in", "inventory_id", inventoryIds]]) : [],
      storeIds.length ? query("store_prices", "*", [["in", "store_id", storeIds]]) : [],
      isAdmin() ? query("profiles", "*") : [],
      storeIds.length ? query("sensitive_product_checks", "*", [["in", "store_id", storeIds], ["eq", "check_date", localDate()]]) : [],
      storeIds.length ? query("suspicious_transactions", "*", [["in", "store_id", storeIds]]) : [],
      storeIds.length ? query("recidivism_entries", "*", [["in", "store_id", storeIds]]) : [],
      storeIds.length ? optionalQuery("testers", [["in", "store_id", storeIds]]) : [],
      storeIds.length ? optionalQuery("tester_checks", [["in", "store_id", storeIds]]) : [],
    ]);
    state.items = extra[0].filter((x) => !x.deleted_at); state.prices = extra[1]; state.profiles = extra[2]; state.sensitiveChecks = extra[3]; state.suspiciousTransactions = extra[4]; state.recidivismEntries = extra[5];
    state.testers = extra[6]; state.testerChecks = extra[7];
    const recidivismEntryIds = state.recidivismEntries.map((entry) => entry.id);
    const hasCheckedTransactions = state.suspiciousTransactions.some((item) => item.checked_at);
    // Bez filtra po id (długi URL przy dużej historii); RLS ogranicza wynik do sklepów użytkownika.
    [state.recidivismChecks, state.transactionChecks] = await Promise.all([
      recidivismEntryIds.length ? query("recidivism_checks", "*", [["in", "entry_id", recidivismEntryIds]]) : [],
      hasCheckedTransactions ? optionalQuery("suspicious_transaction_checks") : [],
    ]);
    SpisownikSync.applyPending(state, await syncEngine.readQueue());
    chooseActive();
    await syncEngine.saveSnapshot();
    await syncEngine.refreshPendingCount();
    el.savedStatus.textContent = `Zsynchronizowano: ${new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" }).format(new Date())}`;
    renderAll();
    void loadAdminAudit(true);
    maybeShowDailyReminder();
  } catch (error) {
    const cached = await syncEngine.readSnapshot(user.id);
    if (cached) {
      state = { ...window.SpisownikSync.emptyState(), ...cached.state }; profile = cached.profile; chooseActive(); await syncEngine.refreshPendingCount(); renderAll();
      showToast("Nie udało się połączyć z serwerem. Pracujesz na danych lokalnych.");
    } else report(error, "Nie udało się pobrać danych.");
  }
}

function chooseActive() {
  const allowed = approvedStoreIds();
  if (!allowed.has(activeStoreId)) activeStoreId = [...allowed][0] || null;
  if (state.inventories.some((x) => x.id === activeInventoryId && x.store_id === activeStoreId)) return;
  const storeInventories = state.inventories.filter((x) => x.store_id === activeStoreId && x.status === "active");
  activeInventoryId = storeInventories.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))[0]?.id || null;
}

function renderAll() {
  const isOffline = !online();
  el.offlineBanner.classList.toggle("hidden", !isOffline);
  el.offlineBanner.textContent = "Brak internetu. Zmiany w spisach zostaną zsynchronizowane po odzyskaniu połączenia. Transakcje, Recydywa i Testery są dostępne tylko do odczytu.";
  el.profileSummary.textContent = profile ? `${profile.display_name || profile.email} · ${isAdmin() ? "administrator" : "pracownik"}` : "";
  el.adminButton.classList.toggle("hidden", !isAdmin());
  renderStores(); renderCategories(); renderInventory(); renderSensitiveProducts(); renderTransactions(); renderRecidivism(); renderTesters(); renderSettings(); renderReminders(); renderAdmin(); renderWorkspace();
  document.querySelectorAll("[data-online-only]").forEach((node) => { node.disabled = isOffline || node.dataset.locked === "true"; });
  el.adminButton.disabled = isOffline;
  renderSyncStatus();
}

function renderStores() {
  const approved = state.stores.filter((s) => approvedStoreIds().has(s.id)).sort(compareStores);
  const filtered = approved.filter((s) => storeMatches(s, el.storeSearch.value));
  el.storeSelect.replaceChildren(...filtered.map((s) => new Option(s.name, s.id)));
  el.storeSelect.value = activeStoreId || "";
  const canRequest = Boolean(user && !isAdmin());
  const hasNoApprovedStores = approved.length === 0;
  el.noStoresState.classList.toggle("hidden", !(canRequest && hasNoApprovedStores));
  el.noStoresTitle.textContent = approved.length ? "Potrzebujesz dostępu do kolejnego sklepu?" : "Nie masz jeszcze dostępu do sklepu";
  el.noStoresDescription.textContent = approved.length
    ? "Wybierz sklep z listy i wyślij prośbę o przypisanie."
    : "Otwórz Ustawienia → Sklepy, wybierz sklep i wyślij prośbę o przypisanie administratorowi.";
}

function renderStoreRequests() {
  if (!el.storeRequestList) return;
  const canRequest = Boolean(user && !isAdmin());
  el.storeRequestsSection.classList.toggle("hidden", !canRequest);
  if (!canRequest) return;
  const stores = state.stores
    .filter((store) => storeMatches(store, el.storeRequestSearch.value))
    .sort(compareStores);
  el.storeRequestsCount.textContent = state.stores.length;
  el.storeRequestList.replaceChildren(...stores.map((store) => {
    const membership = membershipForStore(store.id);
    let detail = "Brak prośby o przypisanie";
    let actions = [["Poproś o przypisanie", () => requestStoreMembership(store)]];
    if (membership?.status === "pending") {
      detail = `Oczekuje na decyzję · zgłoszono ${dateTime(membership.requested_at)}`;
      actions = [];
    } else if (membership?.status === "approved") {
      detail = "Przypisanie aktywne";
      actions = [];
    } else if (membership?.status === "rejected") {
      detail = `Odrzucono${membership.reviewed_at ? ` · ${dateTime(membership.reviewed_at)}` : ""}`;
      actions = [["Ponów prośbę", () => requestStoreMembership(store)]];
    }
    return row(store.name, detail, actions);
  }));
  el.storeRequestEmpty.classList.toggle("hidden", stores.length > 0);
}

async function requestStoreMembership(store) {
  if (!requireOnline()) return;
  const membership = membershipForStore(store.id);
  if (membership?.status === "approved") return showToast("Masz już dostęp do tego sklepu.");
  if (membership?.status === "pending") return showToast("Prośba do tego sklepu już oczekuje na decyzję.");
  const { data, error } = await db.rpc("request_store_membership", { target_store: store.id });
  if (error) return report(error, "Nie udało się wysłać prośby.");
  showToast(data === "approved" ? "Masz już dostęp do tego sklepu." : "Prośba została wysłana do administratora.");
  await loadData();
}

function renderWorkspace() {
  const hasStore = approvedStoreIds().size > 0;
  const sensitive = activeView === "sensitive";
  const transactions = activeView === "transactions";
  const recidivism = activeView === "recidivism";
  const testers = activeView === "testers";
  el.inventoryView.classList.toggle("hidden", !hasStore || sensitive || transactions || recidivism || testers);
  el.sensitiveView.classList.toggle("hidden", !hasStore || !sensitive);
  el.transactionsView.classList.toggle("hidden", !hasStore || !transactions);
  el.recidivismView.classList.toggle("hidden", !hasStore || !recidivism);
  el.testersView.classList.toggle("hidden", !hasStore || !testers);
  el.inventoryTabButton.classList.toggle("active", !sensitive && !transactions && !recidivism && !testers);
  el.sensitiveTabButton.classList.toggle("active", sensitive);
  el.transactionsTabButton.classList.toggle("active", transactions);
  el.recidivismTabButton.classList.toggle("active", recidivism);
  el.testersTabButton.classList.toggle("active", testers);
}

function renderCategories() {
  const selected = el.category.value;
  const options = state.categories.sort((a, b) => a.name.localeCompare(b.name, "pl")).map((c) => new Option(c.name, c.id));
  el.category.replaceChildren(...options);
  el.category.value = state.categories.some((c) => c.id === selected) ? selected : state.categories[0]?.id || "";
  const filter = el.categoryFilter.value;
  el.categoryFilter.replaceChildren(new Option("Wszystkie kategorie", ""), ...state.categories.map((c) => new Option(c.name, c.id)));
  el.categoryFilter.value = filter;
}

function renderInventory() {
  const inventory = activeInventory();
  const archived = inventory?.status === "archived";
  const editable = canEditInventory(inventory);
  el.sessionName.value = inventory?.name || "";
  el.sessionName.disabled = !editable;
  el.addPanel.classList.toggle("hidden", !editable);
  el.archiveBanner.classList.toggle("hidden", !archived);
  el.finishSessionButton.classList.toggle("hidden", !inventory || archived);
  el.cancelSessionButton.classList.toggle("hidden", !inventory || archived);
  el.undoLastItemButton.classList.toggle("hidden", !editable || activeItems().length === 0);
  if (archived) {
    const missing = missingFlags(inventory.id), { deadline } = archiveRetentionInfo(inventory);
    el.archiveStatus.textContent = `${missing ? `${missing} pozycji bez flagi` : "Wszystkie flagi nadane"} · retencja wygasa ${date(deadline)}${isAdmin() ? " · edycja administratora" : ""}`;
    el.restoreArchiveButton.classList.toggle("hidden", !isAdmin());
    el.deleteArchiveButton.classList.toggle("hidden", !isAdmin());
  } else {
    el.restoreArchiveButton.classList.add("hidden");
    el.deleteArchiveButton.classList.add("hidden");
  }
  const queryText = el.searchInput.value.trim().toLocaleLowerCase("pl");
  let products = activeItems().filter((x) => `${x.name} ${x.ean}`.toLocaleLowerCase("pl").includes(queryText))
    .filter((x) => !el.categoryFilter.value || x.category_id === el.categoryFilter.value);
  products.sort(el.sortSelect.value === "name-asc"
    ? (a, b) => a.name.localeCompare(b.name, "pl")
    : el.sortSelect.value === "unit-desc"
      ? (a, b) => b.price - a.price
      : el.sortSelect.value === "total-desc"
        ? (a, b) => b.quantity * b.price - a.quantity * a.price
        : (a, b) => new Date(b.created_at) - new Date(a.created_at));
  el.productList.replaceChildren();
  for (const product of products) {
    const node = el.productTemplate.content.cloneNode(true);
    node.querySelector(".product-name").textContent = product.name;
    node.querySelector(".product-ean").textContent = `EAN/DAN: ${product.ean}`;
    node.querySelector(".quantity-badge").textContent = `${product.quantity} szt.`;
    node.querySelector(".product-price").textContent = `${money(product.price)} / szt.`;
    node.querySelector(".product-category").textContent = categoryName(product.category_id);
    node.querySelector(".product-total").textContent = money(product.quantity * product.price);
    node.querySelector(".edit-button").onclick = () => editProduct(product);
    node.querySelector(".delete-button").onclick = () => deleteProduct(product);
    node.querySelector(".edit-button").classList.toggle("hidden", !editable);
    node.querySelector(".delete-button").classList.toggle("hidden", !editable);
    const flag = node.querySelector(".flag-check");
    flag.classList.toggle("hidden", !archived);
    const checkbox = node.querySelector(".flag-checkbox");
    checkbox.checked = Boolean(product.flag_assigned);
    checkbox.onchange = () => setProductFlag(product, checkbox.checked);
    const verified = node.querySelector(".verified-check");
    verified.classList.toggle("hidden", !archived);
    const verifiedCheckbox = node.querySelector(".verified-checkbox");
    verifiedCheckbox.checked = Boolean(product.verified);
    verifiedCheckbox.onchange = () => setProductVerified(product, verifiedCheckbox.checked);
    const verifiedPeriod = node.querySelector(".verified-period");
    verifiedPeriod.classList.toggle("hidden", !archived);
    const periodLocked = Boolean(product.verified);
    verifiedPeriod.classList.toggle("disabled", periodLocked);
    const fromInput = node.querySelector(".verified-from-input");
    const toInput = node.querySelector(".verified-to-input");
    fromInput.value = product.verified_from || "";
    toInput.value = product.verified_to || "";
    fromInput.disabled = toInput.disabled = periodLocked;
    fromInput.onchange = () => setProductVerifiedPeriod(product, fromInput.value, toInput.value);
    toInput.onchange = () => setProductVerifiedPeriod(product, fromInput.value, toInput.value);
    el.productList.append(node);
  }
  const items = activeItems();
  el.itemsStat.textContent = items.length;
  el.quantityStat.textContent = items.reduce((sum, x) => sum + x.quantity, 0);
  el.valueStat.textContent = money(items.reduce((sum, x) => sum + x.quantity * x.price, 0));
  el.emptyState.classList.toggle("hidden", products.length > 0);
}

function row(title, detail, actions = []) {
  const wrapper = document.createElement("div"); wrapper.className = "session-history-row";
  const text = document.createElement("div"); text.innerHTML = "<strong></strong><span></span>";
  text.querySelector("strong").textContent = title; text.querySelector("span").textContent = detail;
  const buttons = document.createElement("div"); buttons.className = "row-actions";
  for (const [label, handler, danger = false] of actions) {
    const button = document.createElement("button"); button.type = "button"; button.className = danger ? "danger-button compact" : "ghost-button compact"; button.textContent = label; button.onclick = handler; buttons.append(button);
  }
  wrapper.append(text, buttons); return wrapper;
}

let destructiveActionResolver = null;

function deletionReason() {
  const selected = el.destructiveActionReason.value;
  const detail = el.destructiveActionReasonDetail.value.trim();
  return selected === "other" ? detail : selected;
}

function deletionSummary(summary) {
  const lines = [];
  if (summary.store_name) lines.push(`Sklep: ${summary.store_name}`);
  if (summary.inventory_name) lines.push(`Spis: ${summary.inventory_name}`);
  if (summary.status) lines.push(`Status: ${summary.status === "active" ? "aktywny" : "archiwalny"}`);
  if (summary.inventory_count !== undefined) lines.push(`Spisy: ${summary.inventory_count} (aktywnych ${summary.active_inventory_count}, archiwalnych ${summary.archived_inventory_count})`);
  if (summary.item_count !== undefined) lines.push(`Pozycje: ${summary.item_count} (aktywnych ${summary.active_item_count ?? summary.item_count})`);
  if (summary.quantity_total !== undefined) lines.push(`Sztuki: ${summary.quantity_total}`);
  if (summary.value_total !== undefined) lines.push(`Wartość: ${money(summary.value_total)}`);
  if (summary.membership_count !== undefined) lines.push(`Przypisania: ${summary.membership_count}`);
  if (summary.price_count !== undefined) lines.push(`Ceny sklepowe: ${summary.price_count}`);
  if (summary.sensitive_check_count !== undefined) lines.push(`Kontrole produktów wrażliwych: ${summary.sensitive_check_count}`);
  if (summary.transaction_count !== undefined) lines.push(`Podejrzane transakcje: ${summary.transaction_count}`);
  return lines.join("\n") || "Zakres operacji zostanie ponownie sprawdzony na serwerze.";
}

function requestDestructiveConfirmation({ title, actionLabel, summary, storeName = "", irreversible = false }) {
  if (!el.destructiveActionDialog) return Promise.resolve(null);
  el.destructiveActionTitle.textContent = title;
  el.destructiveActionNotice.textContent = irreversible
    ? "Operacja jest nieodwracalna. Spis i jego pozycje zostaną fizycznie usunięte, a wpis audytu pozostanie zachowany."
    : "Operacja jest odwracalna przez 14 dni. Zakres zostanie ponownie sprawdzony po stronie serwera.";
  el.destructiveActionSummary.textContent = deletionSummary(summary);
  el.destructiveActionConfirm.textContent = actionLabel;
  el.destructiveActionStoreName.value = "";
  el.destructiveActionStoreName.placeholder = storeName;
  el.destructiveActionStoreNameField.classList.toggle("hidden", !storeName);
  el.destructiveActionReason.value = "błąd wpisu";
  el.destructiveActionReasonDetail.value = "";
  el.destructiveActionReasonDetailField.classList.add("hidden");
  el.destructiveActionDialog.showModal();
  return new Promise((resolve) => { destructiveActionResolver = resolve; });
}

function finishDestructiveConfirmation(result) {
  const resolver = destructiveActionResolver;
  destructiveActionResolver = null;
  if (el.destructiveActionDialog.open) el.destructiveActionDialog.close();
  resolver?.(result);
}

function renderShortagesSummary() {
  const rows = sortUnverifiedArchiveRows(unverifiedArchiveRows(), el.shortagesSort.value);
  const totals = summarizeUnverifiedArchiveRows(rows);
  el.shortagesStoreName.textContent = activeStoreId ? storeName(activeStoreId) : "Nie wybrano sklepu";
  el.shortagesPositionsStat.textContent = totals.positions;
  el.shortagesQuantityStat.textContent = totals.quantity;
  el.shortagesValueStat.textContent = money(totals.value);
  el.shortagesTableBody.replaceChildren(...rows.map((item) => {
    const tr = document.createElement("tr");
    const values = [
      date(item.archived_at),
      item.inventory_name,
      item.name,
      item.ean,
      item.quantity,
      money(item.price),
      money(item.total),
    ];
    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (index >= 4) cell.className = "numeric";
      tr.append(cell);
    });
    return tr;
  }));
  el.shortagesEmptyState.classList.toggle("hidden", rows.length > 0);
}

function openShortagesSummary() {
  if (!activeStoreId) return showToast("Najpierw wybierz sklep.");
  el.shortagesSort.value = "date-asc";
  renderShortagesSummary();
  el.shortagesSummaryDialog.showModal();
}

function renderSettings() {
  el.storeSettings.replaceChildren();
  for (const store of state.stores.filter((x) => approvedStoreIds().has(x.id) && storeMatches(x, el.storeSettingsSearch.value)).sort(compareStores)) {
    el.storeSettings.append(row(store.name, `Dostęp aktywny · archiwum ${store.retention_days} dni · Recydywa co ${store.recidivism_default_interval_days || Math.min(7, store.retention_days)} dni · ponowna kontrola transakcji co ${store.transaction_recheck_interval_days || 30} dni`));
  }
  el.sessionSettings.replaceChildren();
  for (const inventory of state.inventories.filter((x) => x.store_id === activeStoreId && x.status === "active").sort((a, b) => new Date(b.created_at) - new Date(a.created_at))) {
    el.sessionSettings.append(row(inventory.name, `${date(inventory.created_at)} · aktywny`, [["Otwórz", () => openInventory(inventory.id)]]));
  }
  el.archiveSettings.replaceChildren();
  el.shortagesSummaryButton.disabled = !activeStoreId;
  for (const inventory of state.inventories.filter((x) => x.store_id === activeStoreId && x.status === "archived").sort((a, b) => new Date(b.archived_at) - new Date(a.archived_at))) {
    const missing = missingFlags(inventory.id);
    const { store, retentionDays, deadline, expired } = archiveRetentionInfo(inventory);
    const actions = [["Otwórz", () => openInventory(inventory.id)]];
    if (isAdmin()) {
      actions.push(["Przywróć", () => { openInventory(inventory.id); restoreArchivedInventory(); }]);
      actions.push(["Usuń", () => { openInventory(inventory.id); deleteArchivedInventory(); }, true]);
    }
    el.archiveSettings.append(row(inventory.name, `${store?.name || "Nieznany sklep"} · archiwum ${date(inventory.archived_at)} · retencja ${retentionDays} dni · usunięcie od ${date(deadline)} · ${expired ? "wygasł" : "okres jeszcze trwa"} · ${missing ? `${missing} bez flagi` : "flagi kompletne"}`, actions));
  }
  renderStoreRequests();
  renderShortagesSummary();
}

function renderSensitiveProducts() {
  el.sensitiveProductList.replaceChildren();
  const checks = new Map(state.sensitiveChecks.filter((check) => check.store_id === activeStoreId).map((check) => [check.product_id, check]));
  const products = [...state.sensitiveProducts].sort((a, b) => a.name.localeCompare(b.name, "pl"));
  for (const product of products) {
    const check = checks.get(product.id);
    const card = document.createElement("article");
    card.className = `product-card sensitive-card${check?.quantity > 2 ? " alert" : ""}`;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Wybierz produkt ${product.name}`);
    const media = document.createElement("div"); media.className = "sensitive-product-media";
    if (product.image_path) {
      const image = document.createElement("img");
      image.src = sensitiveImageUrl(product.image_path);
      image.alt = product.name;
      image.loading = "lazy";
      image.onerror = () => media.replaceChildren(createSensitivePlaceholder());
      media.append(image);
    } else media.append(createSensitivePlaceholder());
    const main = document.createElement("div"); main.className = "product-main";
    const title = document.createElement("h3"); title.textContent = product.name;
    const ean = document.createElement("p"); ean.className = "sensitive-ean"; ean.textContent = `EAN: ${product.ean}`;
    const barcodeFrame = document.createElement("div"); barcodeFrame.className = "barcode-frame";
    const barcode = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    barcode.classList.add("sensitive-barcode");
    barcodeFrame.append(barcode);
    main.append(title, ean, barcodeFrame);
    window.SpisownikBarcode?.draw(barcode, product.ean);
    const status = document.createElement("strong");
    status.className = `sensitive-status${check ? check.quantity > 2 ? " alert" : " ok" : ""}`;
    status.textContent = check ? `${check.quantity} szt. · ${check.quantity > 2 ? "ALARM" : "OK"}` : "Do sprawdzenia";
    const details = document.createElement("div"); details.className = "sensitive-product-details"; details.append(main, status);
    card.append(media, details);
    const select = () => {
      el.sensitiveEan.value = product.ean;
      resolveSensitiveEan();
      card.classList.add("selected");
      setTimeout(() => card.classList.remove("selected"), 700);
    };
    card.onclick = select;
    card.onkeydown = (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); } };
    el.sensitiveProductList.append(card);
  }
  el.sensitiveProgress.textContent = `${checks.size} / ${products.length}`;
  el.sensitiveEmptyState.classList.toggle("hidden", products.length > 0);
}

function createSensitivePlaceholder() {
  const placeholder = document.createElement("div");
  placeholder.className = "sensitive-image-placeholder";
  placeholder.setAttribute("aria-hidden", "true");
  placeholder.textContent = "Brak zdjęcia";
  return placeholder;
}

function transactionTypeLabel(item) {
  return item.entry_type === "receipt" ? "Paragon" : "Aplikacja";
}

function transactionDetail(item, history = false) {
  const parts = [];
  if (item.receipt_date) parts.push(`Data paragonu: ${date(`${item.receipt_date}T12:00:00`)}`);
  if (item.note) parts.push(`Notatka: ${item.note}`);
  parts.push(`Dodał(a): ${item.created_by_name} · ${dateTime(item.created_at)}`);
  if (history) {
    const checks = transactionChecksFor(item.id);
    if (checks.length) {
      checks.slice().reverse().forEach((check, index) => parts.push(`${index === 0 ? "Sprawdził(a)" : `Kontrola ${index + 1}`}: ${check.checked_by_name} · ${dateTime(check.checked_at)}`));
    } else parts.push(`Sprawdził(a): ${item.checked_by_name} · ${dateTime(item.checked_at)}`);
    const today = localDate();
    const lastDate = warsawDate(transactionLastCheckedAt(item));
    const ago = daysBetween(lastDate, today);
    if (item.recheck_stopped_at) parts.push(`Przypomnienia wyłączone: ${item.recheck_stopped_by_name || ""} · ${dateTime(item.recheck_stopped_at)}`);
    else parts.push(`Ostatnia kontrola ${ago === 0 ? "dziś" : `${ago} dni temu`} · następna od ${shortDate(transactionNextRecheckDate(item))}${transactionRecheckDue(item, today) ? " · DO PONOWNEJ KONTROLI" : ""}`);
  } else if (!transactionIsEligible(item)) parts.push("Zacznie być liczony następnego dnia.");
  return parts.join("\n");
}

function renderTransactions() {
  const all = activeStoreTransactions();
  const pending = all.filter((item) => !item.checked_at).sort((a, b) =>
    Number(transactionIsEligible(b)) - Number(transactionIsEligible(a)) || new Date(b.created_at) - new Date(a.created_at));
  const today = localDate();
  const history = all.filter((item) => item.checked_at).sort((a, b) =>
    Number(transactionRecheckDue(b, today)) - Number(transactionRecheckDue(a, today))
    || new Date(transactionLastCheckedAt(b)) - new Date(transactionLastCheckedAt(a)));
  const dueRechecks = history.filter((item) => transactionRecheckDue(item, today));
  const eligible = pending.filter(transactionIsEligible);
  el.transactionEligibleStat.textContent = eligible.length;
  el.transactionPendingStat.textContent = pending.length;
  el.transactionCheckedStat.textContent = history.length;
  el.transactionThresholdStatus.textContent = eligible.length >= 5 ? `Próg osiągnięty: ${eligible.length}` : `${eligible.length} / 5`;
  el.transactionPendingList.replaceChildren(...pending.map((item) => {
    const entry = row(`${transactionTypeLabel(item)} · ${item.reference_number}`, transactionDetail(item), [
      ["Sprawdzone", () => checkSuspiciousTransaction(item)],
      ["Edytuj", () => editSuspiciousTransaction(item)],
      ["Usuń", () => deleteSuspiciousTransaction(item), true],
    ]);
    entry.querySelectorAll("button").forEach((button) => { button.disabled = !online(); });
    entry.classList.toggle("transaction-due", transactionIsEligible(item));
    return entry;
  }));
  const activeStore = state.stores.find((store) => store.id === activeStoreId);
  el.transactionRecheckStatus.textContent = dueRechecks.length ? `Do ponownej kontroli: ${dueRechecks.length}` : "";
  el.transactionRecheckNote.textContent = activeStore ? `Sprawdzone wpisy wracają do ponownej kontroli co ${activeStore.transaction_recheck_interval_days || 30} dni (ustawienie sklepu).` : "";
  el.transactionHistoryList.replaceChildren(...history.map((item) => {
    const actions = [["Sprawdzone ponownie", () => recheckSuspiciousTransaction(item)]];
    if (!item.recheck_stopped_at) actions.push(["Wyłącz przypomnienia", () => stopSuspiciousTransactionRechecks(item)]);
    const entry = row(`${transactionTypeLabel(item)} · ${item.reference_number}`, transactionDetail(item, true), actions);
    entry.querySelectorAll("button").forEach((button) => { button.disabled = !online(); });
    entry.classList.toggle("transaction-due", transactionRecheckDue(item, today));
    return entry;
  }));
  el.transactionPendingEmpty.classList.toggle("hidden", pending.length > 0);
  el.transactionHistoryEmpty.classList.toggle("hidden", history.length > 0);
  updateTransactionTypeFields();
}

function recidivismDetail(item) {
  const parts = [];
  const interval = recidivismInterval(item);
  if (item.receipt_date) parts.push(`Data paragonu: ${date(`${item.receipt_date}T12:00:00`)}`);
  parts.push(`Okres: ${interval} dni${item.interval_override_days ? " · wyjątek wpisu" : " · ustawienie sklepu"}`);
  if (!item.closed_at) parts.push(`Następna kontrola: ${date(`${item.next_check_date}T12:00:00`)}${recidivismIsDue(item) ? " · PO TERMINIE" : ""}`);
  if (item.note) parts.push(`Notatka: ${item.note}`);
  parts.push(`Dodał(a): ${item.created_by_name} · ${dateTime(item.created_at)}`);
  for (const check of recidivismChecksFor(item.id)) {
    parts.push(`Kontrola ${dateTime(check.checked_at)} · okres ${date(`${check.period_from}T12:00:00`)}–${date(`${check.period_to}T12:00:00`)} · ${check.checked_by_name}${check.gap_days ? ` · luka ${check.gap_days} dni` : ""}`);
  }
  if (item.closed_at) parts.push(`Zakończył(a): ${item.closed_by_name} · ${dateTime(item.closed_at)}`);
  return parts.join("\n");
}

function renderRecidivism() {
  const all = activeStoreRecidivism();
  const active = all.filter((item) => !item.closed_at).sort((a, b) => Number(recidivismIsDue(b)) - Number(recidivismIsDue(a)) || String(a.next_check_date).localeCompare(String(b.next_check_date)));
  const closed = all.filter((item) => item.closed_at).sort((a, b) => new Date(b.closed_at) - new Date(a.closed_at));
  const due = active.filter(recidivismIsDue);
  el.recidivismDueStat.textContent = due.length; el.recidivismActiveStat.textContent = active.length; el.recidivismClosedStat.textContent = closed.length;
  el.recidivismDueStatus.textContent = due.length ? `${due.length} po terminie` : "Terminy aktualne";
  el.recidivismActiveList.replaceChildren(...active.map((item) => {
    const actions = [];
    if (recidivismIsDue(item)) actions.push(["Potwierdź kontrolę", () => checkRecidivismEntry(item)]);
    actions.push(["Edytuj", () => editRecidivismEntry(item)], ["Zakończ", () => closeRecidivismEntry(item)]);
    if (isAdmin()) actions.push(["Trwale usuń", () => deleteRecidivismEntry(item), true]);
    const entry = row(`${transactionTypeLabel(item)} · ${item.reference_number}`, recidivismDetail(item), actions);
    entry.querySelectorAll("button").forEach((button) => { button.disabled = !online(); });
    entry.classList.toggle("transaction-due", recidivismIsDue(item)); return entry;
  }));
  el.recidivismClosedList.replaceChildren(...closed.map((item) => {
    const actions = isAdmin() ? [["Trwale usuń", () => deleteRecidivismEntry(item), true]] : [];
    const entry = row(`${transactionTypeLabel(item)} · ${item.reference_number}`, recidivismDetail(item), actions);
    entry.querySelectorAll("button").forEach((button) => { button.disabled = !online(); }); return entry;
  }));
  el.recidivismActiveEmpty.classList.toggle("hidden", active.length > 0); el.recidivismClosedEmpty.classList.toggle("hidden", closed.length > 0);
  updateRecidivismTypeFields();
}

function testerStatusLabel(status) { return status === "present" ? "Jest" : "Brak"; }

function testerArchiveDetail(check) {
  const tester = testerById(check.tester_id);
  const range = testerArchiveWindow(check);
  const parts = [`EAN: ${tester?.ean || "—"}`];
  parts.push(`Brak stwierdził(a): ${check.checked_by_name} · ${shortDate(check.check_date)}`);
  parts.push(`Sprawdź nagrania: ${shortDate(range.from)} – ${shortDate(range.to)}${range.lastSeenPresent ? " (od ostatniej kontroli „Jest”)" : " (od dodania testera)"}`);
  if (check.archive_verified_at) parts.push(`Zweryfikował(a): ${check.archive_verified_by_name} · ${dateTime(check.archive_verified_at)}`);
  if (check.archive_note) parts.push(`Notatka: ${check.archive_note}`);
  if (tester?.removed_at) parts.push("Tester usunięty z listy sklepu.");
  return parts.join("\n");
}

function renderTesters() {
  const today = localDate();
  const testers = activeStoreTesters();
  const search = el.testerSearch.value.trim().toLocaleLowerCase("pl");
  const visible = testers
    .filter((tester) => !search || tester.name.toLocaleLowerCase("pl").includes(search) || tester.ean.includes(search))
    .sort((a, b) => Number(Boolean(testerTodayCheck(a, today))) - Number(Boolean(testerTodayCheck(b, today))) || a.name.localeCompare(b.name, "pl"));
  const checkedToday = testers.filter((tester) => testerTodayCheck(tester, today));
  const missingToday = checkedToday.filter((tester) => testerTodayCheck(tester, today).status === "missing");
  const pendingArchive = pendingTesterArchiveChecks();
  el.testersUncheckedStat.textContent = testers.length - checkedToday.length;
  el.testersTotalStat.textContent = testers.length;
  el.testersArchiveStat.textContent = pendingArchive.length;
  el.testersProgress.textContent = testers.length ? `Dziś: ${checkedToday.length} / ${testers.length}${missingToday.length ? ` · braki: ${missingToday.length}` : ""}` : "";
  el.testerList.replaceChildren(...visible.map((tester) => {
    const todayCheck = testerTodayCheck(tester, today);
    const previous = testerPreviousCheck(tester, today);
    const parts = [`EAN: ${tester.ean}`];
    parts.push(previous ? `Poprzednia kontrola: ${shortDate(previous.check_date)} · ${testerStatusLabel(previous.status)} · ${previous.checked_by_name}` : "Jeszcze nie kontrolowany");
    if (todayCheck) parts.push(`Dziś: ${testerStatusLabel(todayCheck.status)} · ${todayCheck.checked_by_name} · ${dateTime(todayCheck.checked_at)}`);
    const entry = row(tester.name, parts.join("\n"), [
      ["Jest", () => setTesterCheck(tester, "present")],
      ["Brak", () => setTesterCheck(tester, "missing")],
      ["Edytuj", () => editTester(tester)],
      ["Usuń", () => removeTester(tester), true],
    ]);
    const [presentButton, missingButton] = entry.querySelectorAll("button");
    presentButton.classList.toggle("tester-status-active", todayCheck?.status === "present");
    missingButton.classList.toggle("tester-status-active", todayCheck?.status === "missing");
    entry.querySelectorAll("button").forEach((button) => { button.disabled = !online(); });
    entry.classList.toggle("tester-present", todayCheck?.status === "present");
    entry.classList.toggle("tester-missing", todayCheck?.status === "missing");
    return entry;
  }));
  el.testerListEmpty.classList.toggle("hidden", visible.length > 0);
  el.testerListEmpty.querySelector("h3").textContent = testers.length ? "Brak wyników" : "Brak testerów";
  el.testerArchiveList.replaceChildren(...pendingArchive.map((check) => {
    const entry = row(testerById(check.tester_id)?.name || "Nieznany tester", testerArchiveDetail(check), [["Zweryfikowane", () => verifyTesterArchive(check)]]);
    entry.querySelectorAll("button").forEach((button) => { button.disabled = !online(); });
    entry.classList.add("transaction-due");
    return entry;
  }));
  el.testerArchiveEmpty.classList.toggle("hidden", pendingArchive.length > 0);
  const verified = (state.testerChecks || []).filter((check) => check.store_id === activeStoreId && check.archive_verified_at)
    .sort((a, b) => new Date(b.archive_verified_at) - new Date(a.archive_verified_at));
  el.testerArchiveHistoryList.replaceChildren(...verified.map((check) => row(testerById(check.tester_id)?.name || "Nieznany tester", testerArchiveDetail(check))));
  el.testerArchiveHistoryEmpty.classList.toggle("hidden", verified.length > 0);
}

function renderReminders() {
  const awaiting = state.inventories.filter((x) => x.store_id === activeStoreId && x.status === "archived" && missingFlags(x.id));
  const transactions = eligibleTransactions();
  const recidivism = dueRecidivismEntries().sort((a, b) => String(a.next_check_date).localeCompare(String(b.next_check_date)) || storeName(a.store_id).localeCompare(storeName(b.store_id), "pl"));
  const rechecks = dueTransactionRechecks();
  const testerArchive = pendingTesterArchiveChecks();
  const reminderCount = awaiting.length + transactions.length + recidivism.length + rechecks.length + testerArchive.length;
  el.reminderBadge.textContent = reminderCount;
  el.remindersButton.classList.toggle("has-badge", reminderCount > 0);
  el.reminderList.replaceChildren(...awaiting.map((x) => row(x.name, `${missingFlags(x.id)} pozycji bez flagi · archiwum do ${date(archiveDeadline(x))}`, [["Otwórz", () => { openInventory(x.id); el.remindersDialog.close(); }]])));
  el.transactionReminderText.textContent = `${transactions.length} wpisów kwalifikuje się do sprawdzenia${transactions.length >= 5 ? " — osiągnięto próg przypomnienia." : "."}`;
  el.transactionReminderList.replaceChildren(...transactions.map((item) =>
    row(`${transactionTypeLabel(item)} · ${item.reference_number}`, transactionDetail(item), [["Otwórz", () => {
      activeView = "transactions"; renderAll(); el.remindersDialog.close();
    }]])));
  el.recidivismReminderText.textContent = `${recidivism.length} ${recidivism.length === 1 ? "monitoring wymaga" : "monitoringi wymagają"} kontroli we wszystkich dostępnych sklepach.`;
  el.recidivismReminderList.replaceChildren(...recidivism.map((item) =>
    row(`${storeName(item.store_id)} · ${transactionTypeLabel(item)} · ${item.reference_number}`, `Termin: ${date(`${item.next_check_date}T12:00:00`)} · okres ${recidivismInterval(item)} dni`, [["Otwórz", () => {
      activeStoreId = item.store_id; chooseActive(); activeView = "recidivism"; renderAll(); el.remindersDialog.close();
    }]])));
  el.transactionRecheckReminderText.textContent = `${rechecks.length} ${rechecks.length === 1 ? "sprawdzony wpis wymaga" : "sprawdzonych wpisów wymaga"} ponownej kontroli.`;
  el.transactionRecheckReminderList.replaceChildren(...rechecks.map((item) =>
    row(`${transactionTypeLabel(item)} · ${item.reference_number}`, `Ostatnia kontrola: ${dateTime(transactionLastCheckedAt(item))} · co ${transactionRecheckInterval(item)} dni`, [["Otwórz", () => {
      activeView = "transactions"; renderAll(); el.remindersDialog.close();
    }]])));
  el.testerReminderText.textContent = `${testerArchive.length} ${testerArchive.length === 1 ? "brak testera wymaga" : "braki testerów wymagają"} weryfikacji na nagraniach.`;
  el.testerReminderList.replaceChildren(...testerArchive.map((check) => {
    const range = testerArchiveWindow(check);
    return row(testerById(check.tester_id)?.name || "Nieznany tester", `Brak od ${shortDate(check.check_date)} · nagrania ${shortDate(range.from)} – ${shortDate(range.to)}`, [["Otwórz", () => {
      activeView = "testers"; renderAll(); el.remindersDialog.close();
    }]]);
  }));
  el.transactionRecheckReminderSection.classList.toggle("hidden", rechecks.length === 0);
  el.testerReminderSection.classList.toggle("hidden", testerArchive.length === 0);
  el.inventoryReminderSection.classList.toggle("hidden", awaiting.length === 0);
  el.transactionReminderSection.classList.toggle("hidden", transactions.length === 0);
  el.recidivismReminderSection.classList.toggle("hidden", recidivism.length === 0);
  el.noRemindersText.classList.toggle("hidden", reminderCount > 0);
}

function renderAdminAudit() {
  if (adminAuditError) {
    el.adminAuditStatus.textContent = adminAuditError;
    el.adminAuditList.replaceChildren();
    el.adminAuditEmpty.classList.add("hidden");
    el.adminDeletedDataStatus.textContent = "";
    el.adminDeletedDataList.replaceChildren();
    el.adminDeletedDataEmpty.classList.add("hidden");
    return;
  }
  const legacyEntries = adminRetentionAudit.map((entry) => ({
    action: entry.action || "delete",
    inventory_name: entry.inventory_name || entry.name || "Nieznany rekord",
    store_name: storeName(entry.store_id),
    occurred_at: entry.deleted_at,
    item_count: entry.item_count ?? 0,
    actor_name: entry.actor_name,
    deleted_by: entry.deleted_by,
    reason: entry.reason || "Brak powodu",
  }));
  const entries = [...auditLog.map((entry) => ({
    action: entry.action,
    inventory_name: entry.metadata?.inventory_name || entry.metadata?.store_name || entry.metadata?.name || entry.entity_type,
    store_name: entry.metadata?.store_name || (entry.metadata?.store_id ? storeName(entry.metadata.store_id) : "—"),
    occurred_at: entry.occurred_at,
    item_count: entry.metadata?.item_count ?? entry.metadata?.active_item_count ?? 0,
    actor_name: entry.actor_name,
    deleted_by: entry.actor_id,
    reason: entry.reason,
  })), ...legacyEntries].sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at));
  el.adminAuditStatus.textContent = entries.length
    ? `${entries.length} ${entries.length === 1 ? "wpis w historii" : "wpisów w historii"}.`
    : "Historia operacji usuwania jest dostępna tylko online.";
  el.adminAuditList.replaceChildren(...entries.map((entry) => {
    const operator = state.profiles.find((profileItem) => profileItem.id === entry.deleted_by);
    const cells = [
      `${entry.action} · ${entry.inventory_name}`,
      entry.store_name || "Nieznany sklep",
      dateTime(entry.occurred_at),
      `${String(entry.item_count ?? 0)} · ${entry.reason || "Brak powodu"}`,
      entry.actor_name || operator?.display_name || operator?.email || "Nieznany użytkownik",
    ];
    const tr = document.createElement("tr");
    cells.forEach((value, index) => {
      const td = document.createElement("td");
      td.textContent = value;
      if (index === 3) td.className = "numeric";
      tr.append(td);
    });
    return tr;
  }));
  el.adminAuditEmpty.classList.toggle("hidden", entries.length > 0);

  el.adminDeletedDataStatus.textContent = deletedData.length
    ? `${deletedData.length} rekordów oczekuje na usunięcie lub przywrócenie.`
    : "Brak usuniętych danych w okresie odzyskiwania.";
  el.adminDeletedDataList.replaceChildren(...deletedData.map((entry) => {
    const typeLabel = entry.entity_type === "store" ? "Sklep" : entry.entity_type === "inventory" ? "Spis" : "Pozycja";
    const scope = entry.entity_type === "item"
      ? `${entry.quantity_total || 0} szt. · ${money(entry.value_total)}`
      : `${entry.item_count || 0} pozycji · ${entry.quantity_total || 0} szt. · ${money(entry.value_total)}`;
    const deadline = entry.recovery_until ? date(entry.recovery_until) : "—";
    const actions = entry.can_restore ? [["Przywróć", () => restoreDeletedData(entry)]] : [];
    return row(
      `${typeLabel} · ${entry.name}`,
      `${entry.store_name ? entry.store_name + " · " : ""}${scope} · usunięto ${dateTime(entry.deleted_at)} · odzysk do ${deadline} · ${entry.reason || "brak powodu"} · ${entry.deleted_by || "Nieznany użytkownik"}`,
      actions,
    );
  }));
  el.adminDeletedDataEmpty.classList.toggle("hidden", deletedData.length > 0);
}

function renderAdmin() {
  if (!isAdmin()) {
    expiredInventories = [];
    adminRetentionAudit = [];
    auditLog = [];
    deletedData = [];
    return;
  }
  const archivedInventories = state.inventories
    .filter((inventory) => inventory.status === "archived" && !inventory.deleted_at)
    .sort((a, b) => new Date(a.archived_at) - new Date(b.archived_at));
  const memberships = state.memberships.filter((membership) => membership.status === "approved").sort((a, b) => {
    const first = state.profiles.find((profileItem) => profileItem.id === a.user_id);
    const second = state.profiles.find((profileItem) => profileItem.id === b.user_id);
    return (first?.display_name || first?.email || "").localeCompare(second?.display_name || second?.email || "", "pl") || storeName(a.store_id).localeCompare(storeName(b.store_id), "pl");
  });
  const pendingMemberships = state.memberships
    .filter((membership) => membership.status === "pending")
    .sort((a, b) => new Date(a.requested_at) - new Date(b.requested_at));

  el.adminStoresCount.textContent = state.stores.length;
  el.adminStoresSummary.textContent = state.stores.length;
  el.adminEmployeesCount.textContent = memberships.length;
  el.adminMembershipSummary.textContent = memberships.length;
  el.adminPendingCount.textContent = pendingMemberships.length;
  el.adminPendingCount.classList.toggle("hidden", pendingMemberships.length === 0);
  el.adminPendingSummary.textContent = pendingMemberships.length;
  el.adminCategoriesCount.textContent = state.categories.length;
  el.adminCategoriesSummary.textContent = state.categories.length;
  el.adminSensitiveCount.textContent = state.sensitiveProducts.length;
  el.adminSensitiveSummary.textContent = state.sensitiveProducts.length;
  el.adminAuditCount.textContent = auditLog.length || adminRetentionAudit.length;

  el.adminTabs.querySelectorAll("[data-admin-tab]").forEach((tab) => {
    const active = tab.dataset.adminTab === adminActiveTab;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  el.adminDialog.querySelectorAll("[data-admin-panel]").forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.adminPanel !== adminActiveTab);
  });

  el.adminRetentionSummary.textContent = expiredInventories.length
    ? `${expiredInventories.length} ${expiredInventories.length === 1 ? "wygasły spis oczekuje" : "wygasłe spisy oczekują"} na decyzję administratora.`
    : "Brak wygasłych archiwów do usunięcia.";
  el.adminRetentionList.replaceChildren(...archivedInventories.map((inventory) => {
    const { store, retentionDays, deadline, expired } = archiveRetentionInfo(inventory);
    return row(
      `${store?.name || "Nieznany sklep"} · ${inventory.name}`,
      `Archiwum ${date(inventory.archived_at)} · retencja ${retentionDays} dni · usunięcie od ${date(deadline)} · ${expired ? "wygasł" : "okres jeszcze trwa"}`,
      [["Trwale usuń", () => deleteArchivedInventory(inventory), true]],
    );
  }));
  el.adminRetentionEmpty.classList.toggle("hidden", archivedInventories.length > 0);
  el.adminStoreList.replaceChildren(...state.stores.filter((x) => !x.deleted_at && storeMatches(x, el.adminStoreSearch.value)).sort(compareStores).map((store) => {
    const wrapper = document.createElement("form"); wrapper.className = "admin-store-row";
    wrapper.innerHTML = `<input name="name" maxlength="80" required /><input name="retention" type="number" min="1" max="365" required aria-label="Dni archiwum" /><input name="recidivismInterval" type="number" min="1" max="365" required aria-label="Domyślny okres Recydywy" title="Domyślny okres Recydywy (dni)" /><input name="transactionRecheckInterval" type="number" min="1" max="365" required aria-label="Ponowna kontrola transakcji co ile dni" title="Ponowna kontrola transakcji co ile dni" /><button class="ghost-button compact" type="submit">Zapisz</button><button class="danger-button compact" type="button">Usuń</button>`;
    wrapper.elements.name.value = store.name; wrapper.elements.retention.value = store.retention_days; wrapper.elements.recidivismInterval.value = store.recidivism_default_interval_days || Math.min(7, store.retention_days);
    wrapper.elements.transactionRecheckInterval.value = store.transaction_recheck_interval_days || 30;
    wrapper.elements.retention.title = "Dni archiwum";
    wrapper.onsubmit = (event) => adminEditStore(event, store);
    wrapper.querySelector(".danger-button").onclick = () => adminDeleteStore(store);
    return wrapper;
  }));
  const selectedEmployee = el.adminEmployeeSelect.value;
  const selectedStore = el.adminMembershipStore.value;
  const workers = state.profiles.filter((profileItem) => profileItem.role === "worker")
    .sort((a, b) => (a.display_name || a.email).localeCompare(b.display_name || b.email, "pl"));
  el.adminEmployeeSelect.replaceChildren(new Option("Wybierz pracownika", ""), ...workers.map((worker) => new Option(worker.display_name || worker.email, worker.id)));
  el.adminEmployeeSelect.value = workers.some((worker) => worker.id === selectedEmployee) ? selectedEmployee : "";
  el.adminMembershipStore.replaceChildren(new Option("Wybierz sklep", ""), ...[...state.stores].filter((store) => !store.deleted_at).sort(compareStores).map((store) => new Option(store.name, store.id)));
  el.adminMembershipStore.value = state.stores.some((store) => store.id === selectedStore) ? selectedStore : "";
  el.adminMembershipList.replaceChildren(...memberships.map((membership) => {
    const worker = state.profiles.find((profileItem) => profileItem.id === membership.user_id);
    return row(worker?.display_name || worker?.email || membership.user_id, storeName(membership.store_id), [["Usuń", () => adminRemoveMembership(membership), true]]);
  }));
  el.adminPendingRequestList.replaceChildren(...pendingMemberships.map((membership) => {
    const worker = state.profiles.find((profileItem) => profileItem.id === membership.user_id);
    const workerName = worker?.display_name || worker?.email || membership.user_id;
    return row(
      workerName,
      `${worker?.email || "Brak adresu e-mail"} · ${storeName(membership.store_id)} · zgłoszono ${dateTime(membership.requested_at)}`,
      [["Zatwierdź", () => adminReviewMembership(membership, true)], ["Odrzuć", () => adminReviewMembership(membership, false), true]],
    );
  }));
  el.adminPendingRequestEmpty.classList.toggle("hidden", pendingMemberships.length > 0);
  el.adminCategoryList.replaceChildren(...[...state.categories].sort((a, b) => a.name.localeCompare(b.name, "pl")).map((category) =>
    row(category.name, category.is_fallback ? "Kategoria chroniona" : "Kategoria globalna", category.is_fallback ? [] : [["Zmień", () => adminRenameCategory(category)], ["Usuń", () => adminDeleteCategory(category), true]])));
  el.sensitiveAdminList.replaceChildren(...state.sensitiveProducts.sort((a, b) => a.name.localeCompare(b.name, "pl")).map((product) =>
    row(product.name, `EAN: ${product.ean}${product.image_path ? " · zdjęcie dodane" : " · bez zdjęcia"}`, [["Edytuj", () => editSensitiveProduct(product)], ["Usuń", () => deleteSensitiveProduct(product), true]])));
  renderAdminAudit();
}

function passwordRecoveryRedirectUrl() {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
}

function clearPasswordRecoveryUrl() {
  if (location.hash || location.search) history.replaceState(null, document.title, location.pathname || "/");
}

function setAuthMode(mode, notice = "") {
  authMode = mode;
  const signup = mode === "signup";
  const requestReset = mode === "request-reset";
  const setPassword = mode === "set-password";
  el.displayNameField.classList.toggle("hidden", !signup);
  el.emailField.classList.toggle("hidden", setPassword);
  el.passwordField.classList.toggle("hidden", requestReset || setPassword);
  el.newPasswordField.classList.toggle("hidden", !setPassword);
  el.confirmPasswordField.classList.toggle("hidden", !setPassword);
  el.displayName.required = signup;
  el.email.required = !setPassword;
  el.password.required = mode === "signin" || signup;
  el.newPassword.required = setPassword;
  el.confirmPassword.required = setPassword;
  el.password.autocomplete = signup ? "new-password" : "current-password";
  el.authTitle.textContent = signup ? "Załóż konto" : requestReset ? "Odzyskaj hasło" : setPassword ? "Ustaw nowe hasło" : "Zaloguj się";
  el.authSubmit.textContent = signup ? "Zarejestruj się" : requestReset ? "Wyślij link" : setPassword ? "Ustaw nowe hasło" : "Zaloguj się";
  el.authModeButton.textContent = signup ? "Masz konto? Zaloguj się" : "Nie masz konta? Zarejestruj się";
  el.authModeButton.classList.toggle("hidden", requestReset || setPassword);
  el.forgotPasswordButton.classList.toggle("hidden", mode !== "signin");
  el.authBackButton.classList.toggle("hidden", !requestReset && !setPassword);
  el.authMessage.textContent = notice;
  el.authError.textContent = "";
}

function showPasswordRecovery(session) {
  passwordRecoveryActive = true;
  user = null;
  el.authView.classList.remove("hidden");
  el.appView.classList.add("hidden");
  el.settingsButton.classList.add("hidden");
  el.remindersButton.classList.add("hidden");
  el.adminButton.classList.add("hidden");
  if (session?.user?.email) el.email.value = session.user.email;
  setAuthMode("set-password");
  el.newPassword.focus();
}

async function authSubmit(event) {
  event.preventDefault(); el.authError.textContent = ""; el.authMessage.textContent = "";
  if (!configured) return el.authError.textContent = "Brak konfiguracji Supabase.";
  if (authMode === "request-reset") {
    const email = el.email.value.trim();
    const result = await db.auth.resetPasswordForEmail(email, { redirectTo: passwordRecoveryRedirectUrl() });
    if (result.error) return el.authError.textContent = result.error.message;
    el.authMessage.textContent = "Jeśli konto z tym adresem istnieje, wysłaliśmy wiadomość z linkiem do zmiany hasła.";
    return;
  }
  if (authMode === "set-password") {
    const newPassword = el.newPassword.value;
    if (newPassword !== el.confirmPassword.value) return el.authError.textContent = "Podane hasła nie są takie same.";
    const result = await db.auth.updateUser({ password: newPassword });
    if (result.error) return el.authError.textContent = result.error.message;
    const signedOut = await db.auth.signOut({ scope: "local" });
    if (signedOut.error) return el.authError.textContent = "Hasło zostało zmienione, ale nie udało się wylogować. Spróbuj ponownie.";
    passwordRecoveryActive = false;
    clearPasswordRecoveryUrl();
    await onAuth(null);
    el.password.value = ""; el.newPassword.value = ""; el.confirmPassword.value = "";
    setAuthMode("signin", "Hasło zostało zmienione. Zaloguj się nowym hasłem.");
    return;
  }
  const credentials = { email: el.email.value.trim(), password: el.password.value };
  const signup = authMode === "signup";
  const result = signup ? await db.auth.signUp({ ...credentials, options: { data: { display_name: el.displayName.value.trim() } } }) : await db.auth.signInWithPassword(credentials);
  if (result.error) el.authError.textContent = result.error.message;
  else if (signup && !result.data.session) showToast("Sprawdź pocztę i potwierdź rejestrację.");
}

async function leavePasswordRecovery() {
  if (passwordRecoveryActive) {
    passwordRecoveryActive = false;
    clearPasswordRecoveryUrl();
    await db?.auth.signOut({ scope: "local" });
    await onAuth(null);
  }
  el.newPassword.value = ""; el.confirmPassword.value = "";
  setAuthMode("signin");
  el.email.focus();
}

function handleAuthStateChange(event, session) {
  if (event === "PASSWORD_RECOVERY") return showPasswordRecovery(session);
  if (passwordRecoveryActive && session) return;
  scheduleAuth(session);
}

async function onAuth(session) {
  user = session?.user || null;
  el.authView.classList.toggle("hidden", Boolean(user)); el.appView.classList.toggle("hidden", !user);
  el.settingsButton.classList.toggle("hidden", !user); el.remindersButton.classList.toggle("hidden", !user); if (!user) el.adminButton.classList.add("hidden");
  if (user) {
    el.savedStatus.textContent = "Pobieranie danych…";
    await loadData();
  } else {
    profile = null; state = window.SpisownikSync.emptyState(); adminRetentionAudit = []; auditLog = []; deletedData = []; adminAuditError = ""; syncEngine.reset();
  }
}

function scheduleAuth(session) {
  const key = session?.access_token || "signed-out";
  if (key === scheduledAuthKey) return;
  scheduledAuthKey = key;
  setTimeout(() => {
    if (passwordRecoveryActive) return;
    onAuth(session).catch((error) => report(error, "Nie udało się uruchomić aplikacji."));
  }, 0);
}

async function refreshCategoryData() {
  state.categories = await query("categories", "*");
  await syncEngine.saveSnapshot();
  renderCategories();
  renderInventory();
  renderAdmin();
}

async function adminAddMembership() {
  if (!requireOnline()) return;
  const userId = el.adminEmployeeSelect.value;
  const storeId = el.adminMembershipStore.value;
  if (!userId || !storeId) return showToast("Wybierz pracownika i sklep.");
  const { error } = await db.from("store_memberships").upsert({
    user_id: userId, store_id: storeId, status: "approved", requested_at: now(), reviewed_at: now(), reviewed_by: user.id,
  });
  if (error) return report(error);
  showToast("Pracownik został przypisany do sklepu.");
  await loadData();
}

async function adminReviewMembership(membership, approve) {
  if (!requireOnline()) return;
  const worker = state.profiles.find((profileItem) => profileItem.id === membership.user_id);
  const workerName = worker?.display_name || worker?.email || membership.user_id;
  const action = approve ? "zatwierdzić" : "odrzucić";
  if (!confirm(`${action[0].toUpperCase()}${action.slice(1)} prośbę ${workerName} o przypisanie do sklepu „${storeName(membership.store_id)}”?`)) return;
  const rpc = approve ? "approve_store_membership" : "reject_store_membership";
  const { error } = await db.rpc(rpc, { target_user: membership.user_id, target_store: membership.store_id });
  if (error) return report(error, `Nie udało się ${approve ? "zatwierdzić" : "odrzucić"} prośby.`);
  showToast(approve ? "Prośba została zatwierdzona." : "Prośba została odrzucona.");
  await loadData();
}

async function adminRemoveMembership(membership) {
  const worker = state.profiles.find((profileItem) => profileItem.id === membership.user_id);
  if (!requireOnline() || !confirm(`Usunąć przypisanie „${worker?.display_name || worker?.email || membership.user_id}” do sklepu „${storeName(membership.store_id)}”?`)) return;
  const { error } = await db.from("store_memberships").delete().eq("user_id", membership.user_id).eq("store_id", membership.store_id);
  if (error) return report(error);
  showToast("Przypisanie zostało usunięte.");
  await loadData();
}

async function adminAddCategory() {
  if (!requireOnline()) return;
  const name = el.adminCategoryName.value.trim();
  if (!name) return;
  if (state.categories.some((category) => category.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return showToast("Kategoria o tej nazwie już istnieje.");
  const { error } = await db.from("categories").insert({ name });
  if (error) return report(error);
  el.adminCategoryName.value = "";
  showToast("Kategoria została dodana.");
  await refreshCategoryData();
}

async function adminRenameCategory(category) {
  if (!requireOnline()) return;
  const name = prompt("Nowa nazwa kategorii:", category.name)?.trim();
  if (!name || name === category.name) return;
  if (state.categories.some((item) => item.id !== category.id && item.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return showToast("Kategoria o tej nazwie już istnieje.");
  const { error } = await db.from("categories").update({ name }).eq("id", category.id);
  if (error) return report(error);
  showToast("Nazwa kategorii została zmieniona.");
  await refreshCategoryData();
}

async function adminDeleteCategory(category) {
  if (!requireOnline() || !confirm(`Usunąć kategorię „${category.name}”? Wszystkie przypisane produkty zostaną przeniesione do „Inne”.`)) return;
  const { error } = await db.rpc("admin_delete_category", { target_category: category.id });
  if (error) return report(error);
  showToast("Kategoria została usunięta, a produkty przeniesione do „Inne”.");
  await loadData();
}

async function adminEditStore(event, store) {
  event.preventDefault(); if (!requireOnline()) return;
  const name = event.currentTarget.elements.name.value.trim();
  const retention = Number(event.currentTarget.elements.retention.value);
  const recidivismInterval = Number(event.currentTarget.elements.recidivismInterval.value);
  const recheckInterval = Number(event.currentTarget.elements.transactionRecheckInterval.value);
  if (!name || !Number.isInteger(retention) || retention < 1 || retention > 365 || !Number.isInteger(recidivismInterval) || recidivismInterval < 1 || recidivismInterval > retention) return showToast("Podaj nazwę, retencję 1–365 dni i okres Recydywy mieszczący się w retencji.");
  if (!Number.isInteger(recheckInterval) || recheckInterval < 1 || recheckInterval > 365) return showToast("Okres ponownej kontroli transakcji musi wynosić od 1 do 365 dni.");
  if (state.stores.some((item) => item.id !== store.id && item.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return showToast("Sklep o tej nazwie już istnieje.");
  const { error } = await db.rpc("update_store_settings", { target_store: store.id, target_name: name, target_retention_days: retention, target_recidivism_default_interval_days: recidivismInterval, target_transaction_recheck_interval_days: recheckInterval }); if (error) return report(error); await loadData();
}
async function adminDeleteStore(store) {
  if (!requireOnline()) return;
  const summary = await loadDeletionPreview("preview_store_deletion", { target_store: store.id });
  if (!summary) return;
  const confirmation = await requestDestructiveConfirmation({
    title: "Usunięcie sklepu do odzyskania",
    actionLabel: "Usuń sklep",
    summary,
    storeName: store.name,
  });
  if (!confirmation) return;
  const { error } = await db.rpc("soft_delete_store", {
    target_store: store.id,
    expected_name: confirmation.expectedName,
    target_reason: confirmation.reason,
  });
  if (error) return report(error);
  showToast("Sklep został przeniesiony do usuniętych danych.");
  await loadData();
}

function openInventory(id) { activeInventoryId = id; renderAll(); if (el.settingsDialog.open) el.settingsDialog.close(); }
async function finishInventory() {
  const inventory = activeInventory();
  if (!inventory || inventory.status !== "active" || !requireOnline()) return;
  if ((await syncEngine.queuedOperationsForInventory(inventory.id)).length || syncEngine.syncing) return showToast("Najpierw zsynchronizuj zmiany tego spisu.");
  if (!confirm("Zakończyć spis i przenieść go do archiwum?")) return;
  const { error } = await db.rpc("archive_inventory", { target_inventory: inventory.id });
  if (error) return report(error);
  showToast("Spis został przeniesiony do archiwum."); await loadData();
}
async function cancelInventory() {
  const inventory = activeInventory();
  if (!inventory || inventory.status !== "active" || !requireOnline()) return;
  if ((await syncEngine.queuedOperationsForInventory(inventory.id)).length || syncEngine.syncing) return showToast("Najpierw zsynchronizuj zmiany tego spisu.");
  const summary = await loadDeletionPreview("preview_inventory_deletion", { target_inventory: inventory.id });
  if (!summary) return;
  const confirmation = await requestDestructiveConfirmation({
    title: "Anulowanie spisu do odzyskania",
    actionLabel: "Anuluj spis",
    summary,
  });
  if (!confirmation) return;
  const { error } = await db.rpc("cancel_inventory", { target_inventory: inventory.id, target_reason: confirmation.reason });
  if (error) return report(error);
  activeInventoryId = null;
  showToast("Spis został anulowany i przeniesiony do usuniętych danych.");
  await loadData();
}

async function loadDeletionPreview(rpc, args) {
  const { data, error } = await db.rpc(rpc, args);
  if (error) { report(error, "Nie udało się przygotować zakresu usunięcia."); return null; }
  return data;
}
async function setProductFlag(product, assigned) {
  const changed = { ...product, flag_assigned: assigned, updated_at: now() };
  SpisownikSync.upsertLocal(state.items, changed); renderAll();
  await syncEngine.enqueue("flag_update", changed);
}
async function setProductVerified(product, verified) {
  const changed = { ...product, verified, updated_at: now() };
  SpisownikSync.upsertLocal(state.items, changed); renderAll();
  await syncEngine.enqueue("verified_update", changed);
}
async function setProductVerifiedPeriod(product, from, to) {
  const changed = { ...product, verified_from: from || null, verified_to: to || null, updated_at: now() };
  SpisownikSync.upsertLocal(state.items, changed); renderAll();
  await syncEngine.enqueue("verified_period_update", changed);
}
async function refreshExpiredInventoryCandidates(silent = false) {
  if (!isAdmin() || !online()) return;
  try {
    const refreshed = await db.rpc("refresh_expired_inventory_candidates");
    if (refreshed.error) throw refreshed.error;
    const result = await db.rpc("get_expired_inventory_candidates");
    if (result.error) throw result.error;
    expiredInventories = result.data || [];
    renderAdmin();
  } catch (error) {
    if (silent) console.error(error);
    else report(error, "Nie udało się odświeżyć listy wygasłych archiwów.");
  }
}

async function deleteArchivedInventory(targetInventory = activeInventory()) {
  const inventory = state.inventories.find((item) => item.id === targetInventory?.id)
    || (targetInventory ? { ...targetInventory, status: "archived" } : null);
  if (!inventory || inventory.status !== "archived" || !isAdmin() || !requireOnline()) return;
  const summary = await loadDeletionPreview("preview_inventory_deletion", { target_inventory: inventory.id });
  if (!summary) return;
  const confirmation = await requestDestructiveConfirmation({
    title: "Trwałe usunięcie archiwalnego spisu",
    actionLabel: "Trwale usuń spis",
    summary,
    irreversible: true,
  });
  if (!confirmation) return;
  const { error } = await db.rpc("delete_archived_inventory", {
    target_inventory: inventory.id,
    target_reason: confirmation.reason,
  });
  if (error) return report(error);
  if (activeInventoryId === inventory.id) activeInventoryId = null;
  showToast("Spis został trwale usunięty. Operacji nie można cofnąć.");
  await loadData();
  await refreshExpiredInventoryCandidates(true);
  await loadAdminAudit(true);
}

async function restoreDeletedData(entry) {
  if (!isAdmin() || !requireOnline() || !entry?.can_restore) return;
  if (!confirm(`Przywrócić ${entry.name}?`)) return;
  const rpc = `restore_deleted_${entry.entity_type}`;
  const { error } = await db.rpc(rpc, { [`target_${entry.entity_type}`]: entry.entity_id });
  if (error) return report(error);
  showToast("Dane zostały przywrócone.");
  await loadData();
  await loadAdminAudit(true);
}

async function restoreArchivedInventory() {
  const inventory = activeInventory();
  if (!inventory || inventory.status !== "archived" || !isAdmin() || !requireOnline()) return;
  if (syncEngine.pendingCount || syncEngine.syncing) return showToast("Najpierw zsynchronizuj wszystkie zmiany.");
  if (!confirm(`Przywrócić spis „${inventory.name}” do aktywnych?`)) return;
  const { error } = await db.rpc("restore_archived_inventory", { target_inventory: inventory.id });
  if (error) return report(error);
  showToast("Spis został przywrócony."); await loadData();
}

async function newInventory() {
  if (!activeStoreId) return;
  const timestamp = now();
  const inventory = { id: crypto.randomUUID(), store_id: activeStoreId, name: defaultInventoryName(), status: "active", created_by: user.id, created_at: timestamp, updated_at: timestamp };
  SpisownikSync.upsertLocal(state.inventories, inventory); activeInventoryId = inventory.id; renderAll();
  await syncEngine.enqueue("inventory_upsert", inventory);
}
async function renameInventory() {
  const inventory = activeInventory(); if (!canEditInventory(inventory)) return;
  const changed = { ...inventory, name: el.sessionName.value.trim() || defaultInventoryName(), updated_at: now() };
  SpisownikSync.upsertLocal(state.inventories, changed); renderAll();
  await syncEngine.enqueue("inventory_upsert", changed);
}

function resetForm() { el.productForm.reset(); el.quantity.value = 1; el.editingId.value = ""; el.formTitle.textContent = "Dodaj produkt"; el.submitButton.textContent = "Dodaj do spisu"; el.cancelEditButton.classList.add("hidden"); el.formError.textContent = ""; renderCategories(); }
function editProduct(product) {
  if (!canEditInventory()) return;
  el.formError.textContent = "";
  el.lookupStatus.textContent = "";
  el.editingId.value = product.id;
  el.ean.value = product.ean;
  el.name.value = product.name;
  el.category.value = product.category_id;
  el.quantity.value = product.quantity;
  el.price.value = String(product.price).replace(".", ",");
  el.formTitle.textContent = "Edytuj produkt";
  el.submitButton.textContent = "Zapisz zmiany";
  el.cancelEditButton.classList.remove("hidden");
  el.addPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  el.ean.focus({ preventScroll: true });
}
async function queueItemDeletion(product) {
  const summary = {
    store_name: storeName(activeStoreId),
    inventory_name: activeInventory()?.name,
    item_count: 1,
    quantity_total: product.quantity,
    value_total: Number(product.quantity) * Number(product.price),
  };
  const confirmation = await requestDestructiveConfirmation({
    title: "Usunięcie pozycji do odzyskania",
    actionLabel: "Usuń pozycję",
    summary,
  });
  if (!confirmation) return;
  const deletedAt = now();
  const deleted = {
    ...product,
    store_id: activeStoreId,
    updated_at: deletedAt,
    deleted_at: deletedAt,
    deletion_reason: confirmation.reason,
  };
  state.items = state.items.filter((item) => item.id !== product.id);
  resetForm(); renderAll();
  await syncEngine.enqueue("item_upsert", deleted);
}

async function deleteProduct(product) {
  if (!canEditInventory()) return;
  await queueItemDeletion(product);
}
async function undoLastItem() {
  if (!canEditInventory()) return;
  const last = [...activeItems()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  if (!last) return showToast("Nie ma pozycji do usunięcia.");
  await queueItemDeletion(last);
}

async function submitProduct(event) {
  event.preventDefault(); if (!activeInventoryId || !canEditInventory()) return;
  const quantity = Number(el.quantity.value), price = Number(el.price.value.replace(",", "."));
  const product = { ean: el.ean.value.trim(), name: el.name.value.trim(), category_id: el.category.value, quantity, price };
  if (!product.ean || !product.name || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0) return el.formError.textContent = "Uzupełnij poprawnie wszystkie pola.";
  const editingId = el.editingId.value;
  const existing = editingId ? state.items.find((item) => item.id === editingId) : null;
  const timestamp = now();
  const item = {
    ...existing, ...product, id: editingId || crypto.randomUUID(), inventory_id: activeInventoryId, store_id: activeStoreId,
    created_at: existing?.created_at || timestamp, updated_at: timestamp, deleted_at: null,
  };
  SpisownikSync.upsertLocal(state.items, item);
  const catalogIndex = state.catalog.findIndex((entry) => entry.ean === item.ean);
  const localCatalog = { ean: item.ean, name: item.name, category_id: item.category_id, updated_at: timestamp, updated_by: user.id };
  if (catalogIndex === -1) state.catalog.push(localCatalog); else state.catalog[catalogIndex] = localCatalog;
  const priceIndex = state.prices.findIndex((entry) => entry.store_id === activeStoreId && entry.ean === item.ean);
  const localPrice = { store_id: activeStoreId, ean: item.ean, price: item.price, updated_at: timestamp, updated_by: user.id };
  if (priceIndex === -1) state.prices.push(localPrice); else state.prices[priceIndex] = localPrice;
  resetForm(); renderAll();
  await syncEngine.enqueue("item_upsert", item);
}

async function resolveEan() {
  const ean = el.ean.value.trim(); if (!ean) return;
  const existing = activeItems().find((x) => x.ean === ean); if (existing) return editProduct(existing);
  const catalog = state.catalog.find((x) => x.ean === ean);
  if (catalog) {
    el.name.value = catalog.name; el.category.value = catalog.category_id;
    const price = state.prices.find((x) => x.store_id === activeStoreId && x.ean === ean); if (price) el.price.value = String(price.price).replace(".", ",");
    el.lookupStatus.textContent = "Uzupełniono ze wspólnego katalogu."; return;
  }
  if (!navigator.onLine) return;
  for (const source of ["openbeautyfacts", "openfoodfacts"]) {
    try { const response = await fetch(`https://world.${source}.org/api/v2/product/${encodeURIComponent(ean)}.json?fields=product_name,product_name_pl,brands`); const data = await response.json(); const found = [data.product?.product_name_pl || data.product?.product_name, data.product?.brands].filter(Boolean).join(" — "); if (found) { el.name.value = found; el.lookupStatus.textContent = "Znaleziono nazwę produktu. Sprawdź dane."; return; } } catch {}
  }
}

async function submitSensitiveCheck(event) {
  event.preventDefault();
  el.sensitiveFormError.textContent = "";
  if (!activeStoreId || !requireOnline()) return;
  const ean = el.sensitiveEan.value.trim();
  const quantity = Number(el.sensitiveQuantity.value);
  const product = state.sensitiveProducts.find((item) => item.ean === ean);
  if (!product) return el.sensitiveFormError.textContent = "Ten kod nie znajduje się na liście produktów wrażliwych.";
  if (!Number.isInteger(quantity) || quantity < 0) return el.sensitiveFormError.textContent = "Podaj prawidłową liczbę sztuk.";
  const { error } = await db.rpc("submit_sensitive_product_check", { target_store: activeStoreId, target_product: product.id, shelf_quantity: quantity });
  if (error) return report(error, "Nie udało się zapisać kontroli.");
  showToast(quantity > 2 ? "Zapisano. Ilość przekracza limit 2 sztuk." : "Kontrola zapisana.");
  el.sensitiveCheckForm.reset();
  await loadData();
}

function resolveSensitiveEan() {
  const ean = el.sensitiveEan.value.trim();
  if (!ean) return;
  const product = state.sensitiveProducts.find((item) => item.ean === ean);
  el.sensitiveFormError.textContent = product ? `Produkt: ${product.name}` : "Ten kod nie znajduje się na liście produktów wrażliwych.";
  if (product) el.sensitiveQuantity.focus();
}

async function saveSensitiveProduct(event) {
  event.preventDefault();
  if (!requireOnline()) return;
  el.sensitiveAdminError.textContent = "";
  const editing = state.sensitiveProducts.find((product) => product.id === el.sensitiveAdminEditingId.value);
  const ean = el.sensitiveAdminEan.value.trim();
  const name = el.sensitiveAdminName.value.trim();
  const image = el.sensitiveAdminImage.files[0];
  if (!ean || !name) return el.sensitiveAdminError.textContent = "Podaj kod EAN i nazwę produktu.";
  if (state.sensitiveProducts.some((product) => product.id !== editing?.id && product.ean === ean)) return el.sensitiveAdminError.textContent = "Produkt z tym kodem EAN już istnieje.";
  if (image && !["image/jpeg", "image/png", "image/webp"].includes(image.type)) return el.sensitiveAdminError.textContent = "Zdjęcie musi być plikiem JPEG, PNG lub WebP.";
  if (image && image.size > 5 * 1024 * 1024) return el.sensitiveAdminError.textContent = "Zdjęcie może mieć maksymalnie 5 MB.";

  let uploadedPath = "";
  let imagePath = editing?.image_path || null;
  if (image) {
    const extension = image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg";
    uploadedPath = `${crypto.randomUUID()}.${extension}`;
    const upload = await db.storage.from("sensitive-product-images").upload(uploadedPath, image, { contentType: image.type, upsert: false });
    if (upload.error) return report(upload.error, "Nie udało się przesłać zdjęcia.");
    imagePath = uploadedPath;
  } else if (editing && el.sensitiveRemoveImage.checked) imagePath = null;

  const payload = { ean, name, image_path: imagePath };
  const result = editing
    ? await db.from("sensitive_products").update(payload).eq("id", editing.id)
    : await db.from("sensitive_products").insert({ ...payload, created_by: user.id });
  if (result.error) {
    if (uploadedPath) await db.storage.from("sensitive-product-images").remove([uploadedPath]);
    return report(result.error, editing ? "Nie udało się zapisać zmian produktu." : "Nie udało się dodać produktu wrażliwego.");
  }
  if (editing?.image_path && editing.image_path !== imagePath) {
    const removal = await db.storage.from("sensitive-product-images").remove([editing.image_path]);
    if (removal.error) report(removal.error, "Produkt zapisano, ale nie udało się usunąć starego zdjęcia.");
  }
  resetSensitiveAdminForm();
  await loadData();
}

function editSensitiveProduct(product) {
  el.sensitiveAdminEditingId.value = product.id;
  el.sensitiveAdminEan.value = product.ean;
  el.sensitiveAdminName.value = product.name;
  el.sensitiveAdminImage.value = "";
  el.sensitiveRemoveImage.checked = false;
  el.sensitiveRemoveImageLabel.classList.toggle("hidden", !product.image_path);
  el.sensitiveAdminSubmit.textContent = "Zapisz zmiany";
  el.sensitiveAdminCancel.classList.remove("hidden");
  el.sensitiveAdminError.textContent = "";
  el.sensitiveAdminEan.focus();
}

function resetSensitiveAdminForm() {
  el.sensitiveAdminForm.reset();
  el.sensitiveAdminEditingId.value = "";
  el.sensitiveAdminSubmit.textContent = "Dodaj";
  el.sensitiveAdminCancel.classList.add("hidden");
  el.sensitiveRemoveImageLabel.classList.add("hidden");
  el.sensitiveAdminError.textContent = "";
}

async function deleteSensitiveProduct(product) {
  if (!requireOnline() || !confirm(`Usunąć „${product.name}” z listy produktów wrażliwych?`)) return;
  const { error } = await db.from("sensitive_products").delete().eq("id", product.id);
  if (error) return report(error, "Nie udało się usunąć produktu.");
  if (product.image_path) {
    const removal = await db.storage.from("sensitive-product-images").remove([product.image_path]);
    if (removal.error) report(removal.error, "Produkt usunięto, ale nie udało się usunąć jego zdjęcia.");
  }
  if (el.sensitiveAdminEditingId.value === product.id) resetSensitiveAdminForm();
  await loadData();
}

function approvedStoresSorted() {
  const allowed = approvedStoreIds();
  return state.stores.filter((store) => allowed.has(store.id)).sort(compareStores);
}

function referenceField(labelText, control) {
  const field = document.createElement("div");
  field.className = "field";
  const label = document.createElement("label");
  label.textContent = labelText;
  field.append(label, control);
  return field;
}

function intervalControl(value = null) {
  const wrapper = document.createElement("div");
  wrapper.className = "interval-control";
  const select = document.createElement("select");
  select.className = "reference-interval";
  select.setAttribute("data-online-only", "");
  select.append(
    new Option("Domyślny sklepu", ""),
    new Option("7 dni", "7"),
    new Option("14 dni", "14"),
    new Option("21 dni", "21"),
    new Option("28 dni", "28"),
    new Option("Własny", "custom"),
  );
  const custom = document.createElement("input");
  custom.className = "reference-custom-interval hidden";
  custom.type = "number"; custom.min = "1"; custom.max = "365"; custom.placeholder = "Dni";
  custom.setAttribute("aria-label", "Własny okres przypomnień"); custom.setAttribute("data-online-only", "");
  select.disabled = !online(); custom.disabled = !online();
  if (value != null) {
    if ([7, 14, 21, 28].includes(Number(value))) select.value = String(value);
    else { select.value = "custom"; custom.value = String(value); custom.classList.remove("hidden"); }
  }
  select.onchange = () => custom.classList.toggle("hidden", select.value !== "custom");
  wrapper.append(select, custom);
  return wrapper;
}

function readInterval(select, custom) {
  if (!select.value) return null;
  return Number(select.value === "custom" ? custom.value : select.value);
}

function createReferenceReceiptRow(container, values = {}, withInterval = false, locked = false) {
  const rowNode = document.createElement("div");
  rowNode.className = `transaction-receipt-row${withInterval ? " recidivism-receipt-row" : ""}`;
  const storeSelect = document.createElement("select"); storeSelect.className = "reference-store"; storeSelect.required = true; storeSelect.setAttribute("data-online-only", "");
  storeSelect.append(new Option("Wybierz sklep", ""), ...approvedStoresSorted().map((store) => new Option(store.name, store.id)));
  storeSelect.value = values.store_id || activeStoreId || ""; storeSelect.disabled = locked || !online(); if (locked) storeSelect.dataset.locked = "true";
  const numberInput = document.createElement("input"); numberInput.className = "reference-number"; numberInput.maxLength = 80; numberInput.required = true; numberInput.value = values.reference_number || ""; numberInput.setAttribute("data-online-only", ""); numberInput.disabled = !online();
  const dateInput = document.createElement("input"); dateInput.className = "reference-date"; dateInput.type = "date"; dateInput.required = true; dateInput.max = localDate(); dateInput.value = values.receipt_date || ""; dateInput.setAttribute("data-online-only", ""); dateInput.disabled = !online();
  rowNode.append(referenceField("Sklep", storeSelect), referenceField("Numer paragonu", numberInput), referenceField("Data paragonu", dateInput));
  if (withInterval) rowNode.append(referenceField("Okres przypomnień", intervalControl(values.interval_override_days)));
  const actions = document.createElement("div"); actions.className = "transaction-receipt-row-actions";
  const remove = document.createElement("button"); remove.type = "button"; remove.className = "ghost-button compact"; remove.textContent = "Usuń wiersz"; remove.setAttribute("data-online-only", "");
  remove.disabled = !online();
  remove.onclick = () => { rowNode.remove(); if (!container.children.length) createReferenceReceiptRow(container, {}, withInterval); };
  remove.classList.toggle("hidden", locked);
  actions.append(remove); rowNode.append(actions); container.append(rowNode); return rowNode;
}

function renderReferenceStoreCheckboxes(container, counter, lockedStoreId = "") {
  const selected = new Set([...container.querySelectorAll("input:checked")].map((input) => input.value));
  if (!selected.size && activeStoreId) selected.add(activeStoreId);
  if (lockedStoreId) { selected.clear(); selected.add(lockedStoreId); }
  container.replaceChildren(...approvedStoresSorted().map((store) => {
    const label = document.createElement("label"); label.className = "transaction-store-option";
    const input = document.createElement("input"); input.type = "checkbox"; input.value = store.id; input.checked = selected.has(store.id); input.disabled = Boolean(lockedStoreId) || !online(); if (lockedStoreId) input.dataset.locked = "true"; input.setAttribute("data-online-only", "");
    input.onchange = () => { counter.textContent = container.querySelectorAll("input:checked").length; };
    label.append(input, document.createTextNode(store.name)); return label;
  }));
  counter.textContent = container.querySelectorAll("input:checked").length;
}

function selectedReferenceStores(container) {
  return [...container.querySelectorAll("input:checked")].map((input) => input.value);
}

function setReferenceReceiptRowsRequired(container, required) {
  container.querySelectorAll(".reference-store, .reference-number, .reference-date").forEach((control) => { control.required = required; });
}

function updateTransactionTypeFields() {
  const application = el.transactionType.value === "application";
  el.transactionNumberField.classList.toggle("hidden", !application);
  el.transactionNumber.required = application;
  el.transactionApplicationStoresField.classList.toggle("hidden", !application);
  el.transactionReceiptRowsField.classList.toggle("hidden", application);
  setReferenceReceiptRowsRequired(el.transactionReceiptRows, !application);
  if (application) renderReferenceStoreCheckboxes(el.transactionStoreCheckboxes, el.transactionSelectedStoresCount, el.transactionEditingStoreId.value);
  else if (!el.transactionReceiptRows.children.length) createReferenceReceiptRow(el.transactionReceiptRows, { store_id: el.transactionEditingStoreId.value || activeStoreId }, false, Boolean(el.transactionEditingId.value));
}

function resetTransactionForm() {
  el.transactionForm.reset(); el.transactionEditingId.value = ""; el.transactionEditingStoreId.value = ""; el.transactionType.value = "receipt";
  el.transactionStoreCheckboxes.replaceChildren(); el.transactionReceiptRows.replaceChildren();
  el.transactionFormTitle.textContent = "Dodaj wpis"; el.transactionSubmitButton.textContent = "Dodaj wpis"; el.transactionCancelEdit.classList.add("hidden"); el.transactionFormError.textContent = "";
  updateTransactionTypeFields();
}

function editSuspiciousTransaction(item) {
  resetTransactionForm();
  el.transactionEditingId.value = item.id; el.transactionEditingStoreId.value = item.store_id; el.transactionType.value = item.entry_type;
  el.transactionNumber.value = item.entry_type === "application" ? item.reference_number : ""; el.transactionNote.value = item.note || "";
  el.transactionReceiptRows.replaceChildren();
  if (item.entry_type === "receipt") createReferenceReceiptRow(el.transactionReceiptRows, item, false, true);
  el.transactionFormTitle.textContent = "Edytuj wpis"; el.transactionSubmitButton.textContent = "Zapisz zmiany"; el.transactionCancelEdit.classList.remove("hidden"); el.transactionFormError.textContent = "";
  updateTransactionTypeFields(); el.transactionForm.scrollIntoView({ behavior: "smooth", block: "start" });
  (item.entry_type === "application" ? el.transactionNumber : el.transactionReceiptRows.querySelector(".reference-number"))?.focus();
}

function transactionEntriesFromForm() {
  const note = el.transactionNote.value.trim() || null;
  if (el.transactionType.value === "application") {
    const number = el.transactionNumber.value.trim();
    return selectedReferenceStores(el.transactionStoreCheckboxes).map((storeId) => ({ store_id: storeId, entry_type: "application", reference_number: number, receipt_date: null, note }));
  }
  return [...el.transactionReceiptRows.children].map((rowNode) => ({
    store_id: rowNode.querySelector(".reference-store").value,
    entry_type: "receipt",
    reference_number: rowNode.querySelector(".reference-number").value.trim(),
    receipt_date: rowNode.querySelector(".reference-date").value,
    note,
  }));
}

function validateTransactionEntries(entries, editingId = "") {
  if (!entries.length) return "Wybierz co najmniej jeden sklep lub dodaj paragon.";
  const batchKeys = new Set();
  for (const entry of entries) {
    if (!entry.store_id || !entry.reference_number) return "Uzupełnij sklep i numer w każdym wpisie.";
    if (entry.entry_type === "receipt" && (!entry.receipt_date || entry.receipt_date > localDate())) return "Podaj datę każdego paragonu nie późniejszą niż dzisiaj.";
    const key = `${entry.store_id}|${entry.entry_type}|${entry.reference_number.toLocaleLowerCase("pl")}`;
    if (batchKeys.has(key)) return "Ta sama pozycja występuje w formularzu więcej niż raz.";
    batchKeys.add(key);
    if (state.suspiciousTransactions.some((item) => item.id !== editingId && !item.checked_at && `${item.store_id}|${item.entry_type}|${item.reference_number.trim().toLocaleLowerCase("pl")}` === key)) return "Taki oczekujący numer już istnieje w jednym z wybranych sklepów.";
  }
  return "";
}

async function submitSuspiciousTransaction(event) {
  event.preventDefault(); el.transactionFormError.textContent = ""; if (!activeStoreId || !requireOnline()) return;
  const id = el.transactionEditingId.value; const entries = transactionEntriesFromForm(); const validation = validateTransactionEntries(entries, id);
  if (validation) return el.transactionFormError.textContent = validation;
  let result;
  if (id) {
    const entry = entries[0];
    result = await db.rpc("update_suspicious_transaction", { target_id: id, target_type: entry.entry_type, target_number: entry.reference_number, target_receipt_date: entry.receipt_date, target_note: entry.note });
  } else result = await db.rpc("add_suspicious_transactions", { target_entries: entries });
  if (result.error) return report(result.error, "Nie udało się zapisać wpisów.");
  showToast(id ? "Wpis został zaktualizowany." : `Dodano ${entries.length} wpisów.`); resetTransactionForm(); await loadData();
}

function setApplicationInterval(value) {
  if (value == null) { el.recidivismApplicationInterval.value = ""; el.recidivismApplicationCustomInterval.value = ""; }
  else if ([7, 14, 21, 28].includes(Number(value))) el.recidivismApplicationInterval.value = String(value);
  else { el.recidivismApplicationInterval.value = "custom"; el.recidivismApplicationCustomInterval.value = String(value); }
  el.recidivismApplicationCustomInterval.classList.toggle("hidden", el.recidivismApplicationInterval.value !== "custom");
}

function updateRecidivismTypeFields() {
  const application = el.recidivismType.value === "application";
  el.recidivismNumberField.classList.toggle("hidden", !application); el.recidivismNumber.required = application;
  el.recidivismApplicationStoresField.classList.toggle("hidden", !application); el.recidivismReceiptRowsField.classList.toggle("hidden", application);
  setReferenceReceiptRowsRequired(el.recidivismReceiptRows, !application);
  if (application) renderReferenceStoreCheckboxes(el.recidivismStoreCheckboxes, el.recidivismSelectedStoresCount, el.recidivismEditingStoreId.value);
  else if (!el.recidivismReceiptRows.children.length) createReferenceReceiptRow(el.recidivismReceiptRows, { store_id: el.recidivismEditingStoreId.value || activeStoreId }, true, Boolean(el.recidivismEditingId.value));
}

function resetRecidivismForm() {
  el.recidivismForm.reset(); el.recidivismEditingId.value = ""; el.recidivismEditingStoreId.value = ""; el.recidivismType.value = "receipt";
  el.recidivismStoreCheckboxes.replaceChildren(); el.recidivismReceiptRows.replaceChildren(); setApplicationInterval(null);
  el.recidivismFormTitle.textContent = "Dodaj monitoring"; el.recidivismSubmitButton.textContent = "Dodaj monitoring"; el.recidivismCancelEdit.classList.add("hidden"); el.recidivismFormError.textContent = "";
  updateRecidivismTypeFields();
}

function editRecidivismEntry(item) {
  resetRecidivismForm(); el.recidivismEditingId.value = item.id; el.recidivismEditingStoreId.value = item.store_id; el.recidivismType.value = item.entry_type;
  el.recidivismNumber.value = item.entry_type === "application" ? item.reference_number : ""; el.recidivismNote.value = item.note || ""; setApplicationInterval(item.interval_override_days);
  el.recidivismReceiptRows.replaceChildren();
  if (item.entry_type === "receipt") createReferenceReceiptRow(el.recidivismReceiptRows, item, true, true);
  el.recidivismFormTitle.textContent = "Edytuj monitoring"; el.recidivismSubmitButton.textContent = "Zapisz zmiany"; el.recidivismCancelEdit.classList.remove("hidden"); el.recidivismFormError.textContent = "";
  updateRecidivismTypeFields(); el.recidivismForm.scrollIntoView({ behavior: "smooth", block: "start" });
  (item.entry_type === "application" ? el.recidivismNumber : el.recidivismReceiptRows.querySelector(".reference-number"))?.focus();
}

function recidivismEntriesFromForm() {
  const note = el.recidivismNote.value.trim() || null;
  if (el.recidivismType.value === "application") {
    const override = readInterval(el.recidivismApplicationInterval, el.recidivismApplicationCustomInterval);
    const number = el.recidivismNumber.value.trim();
    return selectedReferenceStores(el.recidivismStoreCheckboxes).map((storeId) => ({ store_id: storeId, entry_type: "application", reference_number: number, receipt_date: null, note, interval_override_days: override }));
  }
  return [...el.recidivismReceiptRows.children].map((rowNode) => {
    const intervalSelect = rowNode.querySelector(".reference-interval");
    return {
      store_id: rowNode.querySelector(".reference-store").value,
      entry_type: "receipt",
      reference_number: rowNode.querySelector(".reference-number").value.trim(),
      receipt_date: rowNode.querySelector(".reference-date").value,
      note,
      interval_override_days: readInterval(intervalSelect, rowNode.querySelector(".reference-custom-interval")),
    };
  });
}

function validateRecidivismEntries(entries, editingId = "") {
  if (!entries.length) return "Wybierz co najmniej jeden sklep lub dodaj paragon.";
  const batchKeys = new Set();
  for (const entry of entries) {
    const store = state.stores.find((candidate) => candidate.id === entry.store_id);
    if (!store || !entry.reference_number) return "Uzupełnij sklep i numer w każdym wpisie.";
    if (entry.entry_type === "receipt" && (!entry.receipt_date || entry.receipt_date > localDate())) return "Podaj datę każdego paragonu nie późniejszą niż dzisiaj.";
    const interval = entry.interval_override_days == null ? (store.recidivism_default_interval_days || Math.min(7, store.retention_days)) : entry.interval_override_days;
    if (!Number.isInteger(interval) || interval < 1 || interval > 365) return "Okres przypomnień musi wynosić od 1 do 365 dni.";
    if (interval > store.retention_days) return `Okres przypomnień przekracza archiwum sklepu „${store.name}” (${store.retention_days} dni).`;
    const key = `${entry.store_id}|${entry.entry_type}|${entry.reference_number.toLocaleLowerCase("pl")}`;
    if (batchKeys.has(key)) return "Ta sama pozycja występuje w formularzu więcej niż raz.";
    batchKeys.add(key);
    if (allRecidivismEntries().some((item) => item.id !== editingId && !item.closed_at && `${item.store_id}|${item.entry_type}|${item.reference_number.trim().toLocaleLowerCase("pl")}` === key)) return "Taki aktywny numer już istnieje w jednym z wybranych sklepów.";
  }
  return "";
}

async function submitRecidivismEntry(event) {
  event.preventDefault(); el.recidivismFormError.textContent = ""; if (!activeStoreId || !requireOnline()) return;
  const id = el.recidivismEditingId.value; const entries = recidivismEntriesFromForm(); const validation = validateRecidivismEntries(entries, id);
  if (validation) return el.recidivismFormError.textContent = validation;
  let result;
  if (id) {
    const entry = entries[0];
    result = await db.rpc("update_recidivism_entry", { target_id: id, target_type: entry.entry_type, target_number: entry.reference_number, target_receipt_date: entry.receipt_date, target_note: entry.note, target_interval_override_days: entry.interval_override_days });
  } else result = await db.rpc("add_recidivism_entries", { target_entries: entries });
  if (result.error) return report(result.error, "Nie udało się zapisać monitoringu.");
  showToast(id ? "Monitoring został zaktualizowany." : `Dodano ${entries.length} monitoringów.`); resetRecidivismForm(); await loadData();
}

async function checkRecidivismEntry(item) {
  if (!requireOnline() || !confirm(`Potwierdzić okresową kontrolę numeru „${item.reference_number}”?`)) return;
  const { data, error } = await db.rpc("check_recidivism_entry", { target_id: item.id });
  if (error) return report(error, "Nie udało się zapisać kontroli.");
  const gapDays = Number(data?.gap_days || 0);
  showToast(gapDays ? `Kontrola zapisana. Uwaga: ${gapDays} dni nie było już dostępnych w archiwum.` : `Kontrola zapisana. Następny termin: ${date(`${data.next_check_date}T12:00:00`)}.`);
  await loadData();
}

async function closeRecidivismEntry(item) {
  if (!requireOnline() || !confirm(`Zakończyć monitoring numeru „${item.reference_number}”? Historia pozostanie dostępna.`)) return;
  const { error } = await db.rpc("close_recidivism_entry", { target_id: item.id });
  if (error) return report(error, "Nie udało się zakończyć monitoringu.");
  if (el.recidivismEditingId.value === item.id) resetRecidivismForm(); showToast("Monitoring został zakończony."); await loadData();
}

async function deleteRecidivismEntry(item) {
  if (!isAdmin() || !requireOnline() || !confirm(`Trwale usunąć numer „${item.reference_number}” wraz z całą historią kontroli?`)) return;
  const { error } = await db.rpc("delete_recidivism_entry", { target_id: item.id });
  if (error) return report(error, "Nie udało się usunąć wpisu.");
  if (el.recidivismEditingId.value === item.id) resetRecidivismForm(); showToast("Wpis został trwale usunięty."); await loadData();
}

async function deleteSuspiciousTransaction(item) {
  if (!requireOnline() || !confirm(`Usunąć oczekujący wpis „${item.reference_number}”?`)) return;
  const { error } = await db.rpc("delete_suspicious_transaction", { target_id: item.id });
  if (error) return report(error, "Nie udało się usunąć wpisu.");
  if (el.transactionEditingId.value === item.id) resetTransactionForm();
  showToast("Wpis został usunięty.");
  await loadData();
}

async function checkSuspiciousTransaction(item) {
  if (!requireOnline() || !confirm(`Oznaczyć numer „${item.reference_number}” jako sprawdzony?`)) return;
  const { error } = await db.rpc("check_suspicious_transaction", { target_id: item.id });
  if (error) return report(error, "Nie udało się oznaczyć wpisu jako sprawdzony.");
  if (el.transactionEditingId.value === item.id) resetTransactionForm();
  showToast("Wpis został oznaczony jako sprawdzony.");
  await loadData();
}

async function recheckSuspiciousTransaction(item) {
  if (!requireOnline() || !confirm(`Potwierdzić ponowną kontrolę numeru „${item.reference_number}”?`)) return;
  const { error } = await db.rpc("recheck_suspicious_transaction", { target_id: item.id });
  if (error) return report(error, "Nie udało się zapisać ponownej kontroli.");
  showToast("Zapisano ponowną kontrolę.");
  await loadData();
}

async function stopSuspiciousTransactionRechecks(item) {
  if (!requireOnline() || !confirm(`Wyłączyć przypomnienia o ponownej kontroli numeru „${item.reference_number}”? Możesz nadal oznaczać go ręcznie.`)) return;
  const { error } = await db.rpc("stop_suspicious_transaction_rechecks", { target_id: item.id });
  if (error) return report(error, "Nie udało się wyłączyć przypomnień.");
  showToast("Przypomnienia zostały wyłączone.");
  await loadData();
}

function resetTesterForm() {
  el.testerForm.reset(); el.testerEditingId.value = ""; el.testerFormError.textContent = ""; el.testerLookupStatus.textContent = "";
  el.testerFormTitle.textContent = "Dodaj tester"; el.testerSubmitButton.textContent = "Dodaj tester"; el.testerCancelEdit.classList.add("hidden");
}

function resolveTesterEan() {
  const ean = el.testerEan.value.trim();
  el.testerLookupStatus.textContent = "";
  if (!ean) return;
  const existing = activeStoreTesters().find((tester) => tester.ean === ean && tester.id !== el.testerEditingId.value);
  if (existing) { el.testerLookupStatus.textContent = `Ten tester jest już na liście: ${existing.name}`; return; }
  const catalog = state.catalog.find((product) => product.ean === ean);
  if (catalog && !el.testerName.value.trim()) el.testerName.value = catalog.name;
  if (catalog) el.testerLookupStatus.textContent = `Znaleziono w katalogu: ${catalog.name}`;
  el.testerName.focus();
}

function editTester(tester) {
  el.testerEditingId.value = tester.id; el.testerEan.value = tester.ean; el.testerName.value = tester.name;
  el.testerFormError.textContent = ""; el.testerLookupStatus.textContent = "";
  el.testerFormTitle.textContent = "Edytuj tester"; el.testerSubmitButton.textContent = "Zapisz zmiany"; el.testerCancelEdit.classList.remove("hidden");
  el.testerForm.scrollIntoView({ behavior: "smooth", block: "start" }); el.testerName.focus();
}

async function submitTester(event) {
  event.preventDefault(); el.testerFormError.textContent = ""; if (!activeStoreId || !requireOnline()) return;
  const id = el.testerEditingId.value; const ean = el.testerEan.value.trim(); const name = el.testerName.value.trim();
  if (!ean || !name) return el.testerFormError.textContent = "Podaj kod EAN i nazwę produktu.";
  if (activeStoreTesters().some((tester) => tester.id !== id && tester.ean === ean)) return el.testerFormError.textContent = "Ten tester jest już na liście sklepu.";
  const { error } = id
    ? await db.rpc("update_tester", { target_id: id, target_ean: ean, target_name: name })
    : await db.rpc("add_tester", { target_store: activeStoreId, target_ean: ean, target_name: name });
  if (error) return report(error, "Nie udało się zapisać testera.");
  showToast(id ? "Tester został zaktualizowany." : "Tester dodany do spisu sklepu.");
  resetTesterForm(); await loadData(); el.testerEan.focus();
}

async function removeTester(tester) {
  if (!requireOnline() || !confirm(`Usunąć „${tester.name}” ze spisu testerów? Historia kontroli zostanie zachowana.`)) return;
  const { error } = await db.rpc("remove_tester", { target_id: tester.id });
  if (error) return report(error, "Nie udało się usunąć testera.");
  if (el.testerEditingId.value === tester.id) resetTesterForm();
  showToast("Tester został usunięty z listy."); await loadData();
}

async function setTesterCheck(tester, status) {
  if (!requireOnline()) return;
  const { data: checkId, error } = await db.rpc("set_tester_check", { target_tester: tester.id, target_status: status });
  if (error) return report(error, "Nie udało się zapisać kontroli testera.");
  applyLocalTesterCheck(tester, status, checkId);
  if (status === "missing") showToast("Brak testera dodany do weryfikacji na archiwum.");
  renderTesters(); renderReminders();
  void syncEngine.saveSnapshot();
}

// Szybkie odhaczanie na sklepie: zamiast pełnego przeładowania aktualizujemy lokalny stan
// tak samo, jak robi to set_tester_check po stronie serwera.
function applyLocalTesterCheck(tester, status, checkId) {
  const today = localDate();
  const checks = state.testerChecks || (state.testerChecks = []);
  const existing = checks.find((check) => check.tester_id === tester.id && check.check_date === today);
  const checkedBy = profile?.display_name || profile?.email || "";
  const changes = { status, checked_at: now(), checked_by: user?.id, checked_by_name: checkedBy };
  if (status === "present") Object.assign(changes, { archive_verified_at: null, archive_verified_by: null, archive_verified_by_name: null, archive_note: null });
  if (existing) Object.assign(existing, changes, checkId ? { id: checkId } : {});
  else checks.push({ id: checkId, tester_id: tester.id, store_id: tester.store_id, check_date: today, archive_verified_at: null, archive_note: null, ...changes });
}

async function verifyTesterArchive(check) {
  if (!requireOnline()) return;
  const note = prompt(`Weryfikacja na archiwum: ${testerById(check.tester_id)?.name || "tester"}\nNotatka (opcjonalnie), np. co ustalono na nagraniach:`, "");
  if (note === null) return;
  const { error } = await db.rpc("verify_tester_archive", { target_check: check.id, target_note: note.trim() || null });
  if (error) return report(error, "Nie udało się zapisać weryfikacji.");
  showToast("Brak testera oznaczony jako zweryfikowany."); await loadData();
}

async function maybeShowDailyReminder() {
  if (!online() || !activeStoreId) return;
  const today = localDate();
  const hasInventoryReminder = state.inventories.some((x) => x.store_id === activeStoreId && x.status === "archived" && missingFlags(x.id));
  const hasTransactionReminder = eligibleTransactions().length >= 5;
  const hasRecidivismReminder = dueRecidivismEntries().length > 0;
  if (!hasInventoryReminder && !hasTransactionReminder && !hasRecidivismReminder) return;
  const checks = await Promise.all([
    hasInventoryReminder
      ? db.from("reminder_views").select("reminder_date").eq("user_id", user.id).eq("store_id", activeStoreId).eq("reminder_date", today)
      : Promise.resolve({ data: [], error: null }),
    hasTransactionReminder
      ? db.from("transaction_reminder_views").select("reminder_date").eq("user_id", user.id).eq("store_id", activeStoreId).eq("reminder_date", today)
      : Promise.resolve({ data: [], error: null }),
    hasRecidivismReminder
      ? db.from("recidivism_reminder_views").select("reminder_date").eq("user_id", user.id).eq("reminder_date", today)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (checks.some((result) => result.error)) return;
  const saves = [];
  if (hasInventoryReminder && !checks[0].data.length) saves.push(db.from("reminder_views").insert({ user_id: user.id, store_id: activeStoreId, reminder_date: today }));
  if (hasTransactionReminder && !checks[1].data.length) saves.push(db.from("transaction_reminder_views").insert({ user_id: user.id, store_id: activeStoreId, reminder_date: today }));
  if (hasRecidivismReminder && !checks[2].data.length) saves.push(db.from("recidivism_reminder_views").insert({ user_id: user.id, reminder_date: today }));
  if (!saves.length) return;
  const saved = await Promise.all(saves);
  if (saved.every((result) => !result.error) && !el.remindersDialog.open) el.remindersDialog.showModal();
}

async function migrateLegacy() {
  if (!requireOnline() || localStorage.getItem(MIGRATION_KEY)) return showToast("Import został już wykonany.");
  const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null"); if (!legacy?.sessions?.length) return showToast("Nie znaleziono lokalnych danych.");
  let importedStores = 0;
  for (const oldStore of legacy.stores || []) {
    let store = state.stores.find((x) => x.name === oldStore.name);
    if (!store && isAdmin()) { const result = await db.from("stores").insert({ name: oldStore.name, created_by: user.id }).select().single(); if (result.error) return report(result.error); store = result.data; }
    if (!store || (!isAdmin() && !approvedStoreIds().has(store.id))) continue;
    importedStores += 1;
    for (const oldSession of legacy.sessions.filter((x) => x.storeId === oldStore.id)) {
      const inserted = await db.from("inventories").insert({ store_id: store.id, name: oldSession.name, created_by: user.id, created_at: new Date(oldSession.createdAt).toISOString() }).select().single();
      if (inserted.error) return report(inserted.error);
      for (const item of oldSession.products || []) {
        const category = state.categories.find((x) => x.name.toLocaleLowerCase("pl") === item.category?.toLocaleLowerCase("pl")) || state.categories.find((x) => x.is_fallback);
        await db.from("catalog_products").upsert({ ean: item.ean, name: item.name, category_id: category.id, updated_by: user.id });
        await db.from("store_prices").upsert({ store_id: store.id, ean: item.ean, price: item.price, updated_by: user.id });
        await db.from("inventory_items").insert({ inventory_id: inserted.data.id, ean: item.ean, name: item.name, category_id: category.id, quantity: item.quantity, price: item.price });
      }
    }
  }
  if (!importedStores) return showToast("Nie znaleziono pasujących sklepów z aktywnym dostępem.");
  localStorage.setItem(MIGRATION_KEY, "true"); showToast("Import zakończony."); await loadData();
}

function exportBackup() { const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), profile, state }, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `spisownik-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); }
function exportCsv() { const inventory = activeInventory(); if (!inventory) return; const esc = (v) => `"${String(v).replaceAll('"', '""')}"`; const rows = [["Sklep", storeName(activeStoreId)], ["Nazwa spisu", inventory.name], [], ["EAN / DAN", "Nazwa", "Kategoria", "Ilość", "Cena"], ...activeItems().map((x) => [x.ean, x.name, categoryName(x.category_id), x.quantity, x.price])]; const blob = new Blob([`\uFEFF${rows.map((r) => r.map(esc).join(";")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${inventory.name}.csv`; a.click(); URL.revokeObjectURL(a.href); }

async function startScanner(onResult) {
  if (!window.ZXingBrowser?.BrowserMultiFormatReader) return showToast("Skaner nie jest dostępny.");
  try { el.scannerDialog.showModal(); const reader = new ZXingBrowser.BrowserMultiFormatReader(); scannerControls = await reader.decodeFromVideoDevice(undefined, el.scannerVideo, (result) => { const value = result?.getText?.(); if (value) { stopScanner(); onResult(value); } }); } catch { stopScanner(); showToast("Nie udało się uruchomić aparatu."); }
}
function stopScanner() { scannerControls?.stop?.(); scannerControls = null; el.scannerVideo.srcObject?.getTracks().forEach((x) => x.stop()); el.scannerVideo.srcObject = null; if (el.scannerDialog.open) el.scannerDialog.close(); }

el.destructiveActionReason.onchange = () => {
  const customReason = el.destructiveActionReason.value === "other";
  el.destructiveActionReasonDetailField.classList.toggle("hidden", !customReason);
  if (customReason) el.destructiveActionReasonDetail.focus();
};
el.destructiveActionCancel.onclick = () => finishDestructiveConfirmation(null);
el.destructiveActionDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  finishDestructiveConfirmation(null);
});
el.destructiveActionConfirm.onclick = () => {
  const reason = deletionReason();
  if (!reason) return showToast("Podaj powód operacji.");
  const storeFieldVisible = !el.destructiveActionStoreNameField.classList.contains("hidden");
  const expectedName = storeFieldVisible ? el.destructiveActionStoreName.value.trim() : "";
  if (storeFieldVisible && !expectedName) return showToast("Wpisz dokładną nazwę sklepu.");
  finishDestructiveConfirmation({ reason, expectedName });
};
el.authForm.onsubmit = authSubmit;
el.authModeButton.onclick = () => setAuthMode(authMode === "signup" ? "signin" : "signup");
el.forgotPasswordButton.onclick = () => { setAuthMode("request-reset"); el.email.focus(); };
el.authBackButton.onclick = leavePasswordRecovery;
el.productForm.onsubmit = submitProduct; el.cancelEditButton.onclick = resetForm; el.undoLastItemButton.onclick = undoLastItem; el.storeSelect.onchange = () => { activeStoreId = el.storeSelect.value; activeInventoryId = null; resetTransactionForm(); resetRecidivismForm(); resetTesterForm(); chooseActive(); renderAll(); maybeShowDailyReminder(); };
el.storeSearch.oninput = renderStores; el.storeRequestSearch.oninput = renderStoreRequests; el.storeSettingsSearch.oninput = renderSettings; el.adminStoreSearch.oninput = renderAdmin;
el.openStoreRequestsButton.onclick = () => { renderSettings(); el.settingsDialog.showModal(); el.storeRequestSearch.focus(); };
el.adminTabs.querySelectorAll("[data-admin-tab]").forEach((tab) => {
  tab.onclick = () => { adminActiveTab = tab.dataset.adminTab; renderAdmin(); };
  tab.onkeydown = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...el.adminTabs.querySelectorAll("[data-admin-tab]")];
    const current = tabs.indexOf(tab);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    adminActiveTab = tabs[next].dataset.adminTab;
    renderAdmin();
    tabs[next].focus();
  };
});
el.sessionName.onchange = renameInventory; el.newSessionButton.onclick = newInventory; el.finishSessionButton.onclick = finishInventory; el.cancelSessionButton.onclick = cancelInventory; el.restoreArchiveButton.onclick = restoreArchivedInventory; el.deleteArchiveButton.onclick = () => deleteArchivedInventory(); $("#lookupButton").onclick = resolveEan; el.ean.onchange = resolveEan;
el.searchInput.oninput = renderInventory; el.categoryFilter.onchange = renderInventory; el.sortSelect.onchange = renderInventory;
el.shortagesSummaryButton.onclick = openShortagesSummary; el.shortagesSort.onchange = renderShortagesSummary;
el.inventoryTabButton.onclick = () => { activeView = "inventories"; renderWorkspace(); };
el.sensitiveTabButton.onclick = () => { activeView = "sensitive"; renderWorkspace(); renderSensitiveProducts(); };
el.transactionsTabButton.onclick = () => { activeView = "transactions"; renderWorkspace(); renderTransactions(); };
el.recidivismTabButton.onclick = () => { activeView = "recidivism"; renderWorkspace(); renderRecidivism(); };
el.sensitiveCheckForm.onsubmit = submitSensitiveCheck; el.sensitiveEan.onchange = resolveSensitiveEan;
el.transactionForm.onsubmit = submitSuspiciousTransaction;
el.transactionType.onchange = updateTransactionTypeFields;
el.transactionAddReceiptRow.onclick = () => createReferenceReceiptRow(el.transactionReceiptRows);
el.transactionCancelEdit.onclick = resetTransactionForm;
el.recidivismForm.onsubmit = submitRecidivismEntry;
el.recidivismType.onchange = updateRecidivismTypeFields;
el.recidivismAddReceiptRow.onclick = () => createReferenceReceiptRow(el.recidivismReceiptRows, {}, true);
el.recidivismApplicationInterval.onchange = () => el.recidivismApplicationCustomInterval.classList.toggle("hidden", el.recidivismApplicationInterval.value !== "custom");
el.recidivismCancelEdit.onclick = resetRecidivismForm;
el.testersTabButton.onclick = () => { activeView = "testers"; renderWorkspace(); renderTesters(); };
el.testerForm.onsubmit = submitTester;
el.testerCancelEdit.onclick = resetTesterForm;
el.testerEan.onchange = resolveTesterEan;
el.testerEan.onkeydown = (event) => { if (event.key === "Enter") { event.preventDefault(); resolveTesterEan(); } };
el.testerSearch.oninput = renderTesters;
el.sensitiveAdminForm.onsubmit = saveSensitiveProduct;
el.sensitiveAdminCancel.onclick = resetSensitiveAdminForm;
$("#adminAddMembership").onclick = adminAddMembership;
$("#adminAddCategory").onclick = adminAddCategory;
$("#adminAddStore").onclick = async () => {
  if (!requireOnline()) return;
  const name = $("#adminStoreName").value.trim(), retention_days = Number($("#adminRetention").value), recidivism_default_interval_days = Number($("#adminRecidivismInterval").value);
  const transaction_recheck_interval_days = Number($("#adminTransactionRecheckInterval").value);
  if (!name || !Number.isInteger(retention_days) || retention_days < 1 || retention_days > 365 || !Number.isInteger(recidivism_default_interval_days) || recidivism_default_interval_days < 1 || recidivism_default_interval_days > retention_days) return showToast("Podaj nazwę, retencję 1–365 dni i okres Recydywy mieszczący się w retencji.");
  if (!Number.isInteger(transaction_recheck_interval_days) || transaction_recheck_interval_days < 1 || transaction_recheck_interval_days > 365) return showToast("Okres ponownej kontroli transakcji musi wynosić od 1 do 365 dni.");
  if (state.stores.some((store) => store.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return showToast("Sklep o tej nazwie już istnieje.");
  const { error } = await db.from("stores").insert({ name, retention_days, recidivism_default_interval_days, transaction_recheck_interval_days, created_by: user.id }); if (error) report(error); else { $("#adminStoreName").value = ""; await loadData(); }
};
el.settingsButton.onclick = () => { renderAll(); el.settingsDialog.showModal(); }; el.remindersButton.onclick = () => el.remindersDialog.showModal();
el.adminButton.onclick = () => { adminActiveTab = "stores"; renderAll(); el.adminDialog.showModal(); refreshExpiredInventoryCandidates(); void loadAdminAudit(true); };
el.adminRetentionRefreshButton.onclick = () => refreshExpiredInventoryCandidates();
el.adminAuditRefreshButton.onclick = () => loadAdminAudit();
el.syncButton.onclick = () => syncEngine.syncPending();
$("#logoutButton").onclick = async () => {
  const userId = user?.id;
  if (!userId) return setAuthMode("signin");
  const queued = await syncEngine.readQueue();
  if (queued.length && !confirm(`Masz ${queued.length} niewysłanych zmian. Odrzucić je i wylogować się?`)) return;
  await syncEngine.clearOfflineData(userId);
  adminRetentionAudit = [];
  auditLog = [];
  deletedData = [];
  adminAuditError = "";
  await db.auth.signOut({ scope: "local" });
  setAuthMode("signin");
}; $("#migrateButton").onclick = migrateLegacy; $("#exportBackupButton").onclick = exportBackup; $("#exportCsvButton").onclick = exportCsv;
$("#scanButton").onclick = () => startScanner((value) => { el.ean.value = value; resolveEan(); });
el.testerScanButton.onclick = () => startScanner((value) => { el.testerEan.value = value; resolveTesterEan(); }); $("#closeScannerButton").onclick = stopScanner; el.scannerDialog.addEventListener("close", stopScanner);
document.querySelectorAll("[data-close]").forEach((button) => button.onclick = () => document.getElementById(button.dataset.close).close());
$("#themeButton").onclick = () => { const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = theme; localStorage.setItem(THEME_KEY, theme); };
window.addEventListener("online", () => syncEngine.syncPending());
window.addEventListener("offline", () => { auditLog = []; deletedData = []; renderAll(); });
document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
el.configWarning.classList.toggle("hidden", configured);
setAuthMode(passwordRecoveryActive ? "set-password" : "signin");
if (configured) {
  db.auth.onAuthStateChange(handleAuthStateChange);
  db.auth.getSession().then(({ data, error }) => {
    if (error) report(error, "Nie udało się odczytać sesji.");
    else if (passwordRecoveryActive && !data.session) {
      passwordRecoveryActive = false;
      clearPasswordRecoveryUrl();
      setAuthMode("request-reset");
      el.authError.textContent = "Link do zmiany hasła jest nieprawidłowy lub wygasł. Wyślij nową wiadomość.";
    } else if (!passwordRecoveryActive) scheduleAuth(data.session);
  });
}
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./service-worker.js");
