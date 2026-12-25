// ============================================================
// GLOBAL STATE
// ============================================================
let allClients = [];
let allProducts = [];
let allStores = [];
let priceHistory = [];
let discountMethod = "Sequential";
let savedTx = [];
let currentSale = { lines: [], gross: 0, discount: 0, total: 0 };
let currentRet = { lines: [], total: 0 };
let currentRep = null;
let allInvoices = [];
let currentStatementData = { invoices: [], payments: [], returns: [] };

let currentReportMode = 'sales';
let rawServerSales = [];
let rawServerBalances = [];
let rawServerPayments = [];
let rawServerReturns = [];
let rawServerOpening = {};

let lastSyncTime = 0;
let syncIntervalMs = 15 * 60 * 1000;
let syncIntervalTimer = null;

const API_ROOT = 'https://saluteonline.runasp.net/api';
const API_BASE = `${API_ROOT}/MobileData`;
const AUTH_BASE = `${API_ROOT}/MobileAuth`;
const VALID_SYNC_INTERVALS = [0, 900000, 1800000, 3600000];
const DEFAULT_SYNC_INTERVAL_MS = 900000;

// ============================================================
// BILINGUAL SUPPORT (EN / AR)
// ============================================================
let currentLang = localStorage.getItem('salute_lang') || 'en';

const I18N = {
    en: {
        'app.title': 'Salute Field App',
        'sync.manual': 'Manual', 'sync.15m': '15 min', 'sync.30m': '30 min', 'sync.1h': '1 hr',
        'conn.offline': 'Offline', 'conn.online': 'Online',
        'login.title': 'Sign In', 'login.email': 'Email', 'login.password': 'Password', 'login.signIn': 'Sign In', 'login.signingIn': 'Signing in...',
        'nav.logout': 'Logout',
        'tab.sales': 'Sales', 'tab.returns': 'Returns', 'tab.payments': 'Payments', 'tab.statement': 'Statement', 'tab.reports': 'Reports',
        'discount.label': 'Discount:',
        'disc.methodSequential': 'Sequential (Compound)', 'disc.methodAdditive': 'Additive (Sum)',
        'method.prefix': 'Method: ',
        'sale.invoiceNo': 'Invoice #', 'common.date': 'Date', 'common.client': 'Client', 'common.store': 'Store',
        'sale.selectProduct': 'Select Product', 'common.qty': 'Qty', 'common.price': 'Price',
        'sale.regPct': 'Reg%', 'sale.cashPct': 'Cash%', 'sale.addPct': 'Add%', 'sale.addLine': '+ Add Line',
        'sale.paymentType': 'Payment Type', 'pay.credit': 'Credit', 'pay.cash': 'Cash', 'sale.amountPaid': 'Amount Paid',
        'sale.currentInvoice': 'Current Invoice', 'common.product': 'Product', 'common.disc': 'Disc', 'common.net': 'Net',
        'sale.grossTotal': 'Gross Total:', 'sale.totalDiscount': 'Total Discount:', 'sale.grandNet': 'Grand Net Total:',
        'ret.originalInvoice': 'Original Invoice', 'common.selectClientFirst': '-- Select Client first --',
        'ret.tickLines': 'Invoice Lines — tick what you are returning', 'ret.selectClientAndInv': 'Select a client and invoice to load lines.',
        'ret.returnNo': 'Return #', 'ret.itemsToReturn': 'Items to Return (Net Prices)', 'common.netPrice': 'Net Price',
        'common.total': 'Total', 'ret.totalReturn': 'Total Return:',
        'pay.invoiceToPay': 'Invoice to Pay', 'pay.receiptNo': 'Receipt #', 'pay.amountToPay': 'Amount to Pay',
        'stmt.selectInvoice': 'Select Invoice', 'common.balance': 'Balance', 'stmt.invoiceLines': 'Invoice Lines',
        'common.discPct': 'Disc%', 'common.src': 'Src', 'common.amount': 'Amount',
        'rep.sales': '📄 Sales', 'rep.balances': '📊 Balances', 'rep.fromDate': 'From Date', 'rep.toDate': 'To Date',
        'rep.show': 'Show', 'rep.selectDates': "Select dates and click 'Show'",
        'rep.totalSales': 'Total Sales', 'rep.totalBalance': 'Total Balance', 'rep.totalBilled': 'Total Billed', 'rep.outstanding': 'Outstanding',
        'rep.col.date': 'Date', 'rep.col.invoice': 'Invoice', 'rep.col.client': 'Client', 'rep.col.total': 'Total',
        'rep.col.paid': 'Paid', 'rep.col.returns': 'Returns', 'rep.col.balance': 'Balance',
        'rep.col.invoices': 'Invoices', 'rep.col.totalBilled': 'Total Billed', 'rep.col.collected': 'Collected', 'rep.col.outstanding': 'Outstanding',
        'saved.title': 'Saved Transactions (Pending Export)', 'saved.hint': 'Delete any mistake before Export',
        'common.type': 'Type', 'common.invNo': 'Inv#',
        'btn.exportExcel': '💾 Export Excel', 'btn.clearAll': '🗑️ Clear All',
        'post.on': '☁️ Server Posting: ON', 'post.off': '📱 Local Only (Excel)',
        'btn.postSale': '💾 Post Invoice to System', 'btn.localSale': '💾 Save Invoice (Local)',
        'btn.postRet': '💾 Post Return to System', 'btn.localRet': '💾 Save Return (Local)',
        'btn.postPay': '💾 Post Payment to System', 'btn.localPay': '💾 Save Payment (Local)',
        'common.selectClient': '-- Select Client --', 'common.selectProduct': '-- Select Product --',
        'common.selectInvoice': '-- Select Invoice --', 'common.loading': 'Loading...',
        'common.noInvoices': '-- No invoices found --', 'common.noInvoicesFound': 'No invoices found.',
        'common.selectClientFirstMsg': 'Select a client first.',
        'stmt.general': 'General', 'stmt.localUnsynced': '📱 Local (Unsynced)', 'stmt.server': '☁️ Server',
        'stmt.generalTx': 'General Transactions', 'stmt.generalNoLines': 'General Transactions (No specific invoice lines)',
        'stmt.paymentAtInvoice': 'Payment at Invoice', 'stmt.noPayments': 'No Payments', 'stmt.noReturns': 'No Returns',
        'js.sale.fillHeader': 'Fill header and add lines.', 'js.sale.selectProduct': 'Select a product',
        'js.sale.qtyGtZero': 'Quantity must be > 0', 'js.sale.clearConfirm': 'Clear this entire current invoice?',
        'js.postFailed': 'Post failed: ', 'js.alreadyPosted': 'Already posted to system (', 'js.invoicePosted': 'Invoice posted to system: ',
        'js.netErrorLocal': 'Network error. Saving locally instead.',
        'js.ret.fill': 'Fill return # and select at least one line to return.',
        'js.ret.clearConfirm': 'Clear this entire current return?',
        'js.ret.posted': 'Return posted to system: ', 'js.ret.savedLocal': 'Return saved locally. It will be exported in the Excel file.',
        'js.pay.selectInv': 'Select an invoice and enter a positive amount.',
        'js.pay.posted': 'Payment posted to system.', 'js.pay.savedLocal': 'Payment saved locally. It will be exported in the Excel file.',
        'js.saved.deleted': 'Delete this saved transaction? This cannot be undone.',
        'js.saved.clearAll': 'Clear ALL saved transactions? This cannot be undone.',
        'js.noDataExport': 'No data to export.', 'js.logoutConfirm': 'Logout?',
        'js.err.emailPass': 'Email and password are required.', 'js.err.invalid': 'Invalid credentials.',
        'js.err.noToken': 'Server did not return a token. Check MobileAuthController.',
        'js.err.network': 'Cannot reach server. Try again.',
        'js.sync.never': '🔄 Never synced', 'js.sync.syncing': '⏳ Syncing...', 'js.sync.ok': '✅ Synced ',
        'js.sync.failed': '⚠️ Sync failed', 'js.sync.loginReq': '🔒 Login required', 'js.sync.timeout': '--',
        'js.rep.noData': 'No data found ', 'js.rep.serverOrLocal': 'on server or locally', 'js.rep.localOnly': 'locally',
        'js.rep.forPeriod': ' for this period.', 'js.rep.error': 'Reports error: ',
        'js.ret.noLines': '<p class="text-muted small mb-0">Select a client and invoice to load lines.</p>',
        'js.ret.sold': 'Sold', 'js.ret.ret': 'Ret',
        'saved.badge': ' Saved'
    },
    ar: {
        'app.title': 'تطبيق سلوت الميداني',
        'sync.manual': 'يدوي', 'sync.15m': '15 دقيقة', 'sync.30m': '30 دقيقة', 'sync.1h': 'ساعة',
        'conn.offline': 'غير متصل', 'conn.online': 'متصل',
        'login.title': 'تسجيل الدخول', 'login.email': 'البريد الإلكتروني', 'login.password': 'كلمة المرور', 'login.signIn': 'دخول', 'login.signingIn': 'جاري الدخول...',
        'nav.logout': 'خروج',
        'tab.sales': 'المبيعات', 'tab.returns': 'المرتجعات', 'tab.payments': 'المدفوعات', 'tab.statement': 'كشف الحساب', 'tab.reports': 'التقارير',
        'discount.label': 'الخصم:',
        'disc.methodSequential': 'متسلسل (تراكمي)', 'disc.methodAdditive': 'جمعي',
        'method.prefix': 'الطريقة: ',
        'sale.invoiceNo': 'رقم الفاتورة', 'common.date': 'التاريخ', 'common.client': 'العميل', 'common.store': 'المخزن',
        'sale.selectProduct': 'اختر المنتج', 'common.qty': 'الكمية', 'common.price': 'السعر',
        'sale.regPct': 'خصم%', 'sale.cashPct': 'نقدي%', 'sale.addPct': 'إضافي%', 'sale.addLine': '+ إضافة صنف',
        'sale.paymentType': 'طريقة الدفع', 'pay.credit': 'آجل', 'pay.cash': 'نقدي', 'sale.amountPaid': 'المدفوع',
        'sale.currentInvoice': 'الفاتورة الحالية', 'common.product': 'المنتج', 'common.disc': 'خصم', 'common.net': 'الصافي',
        'sale.grossTotal': 'الإجمالي قبل الخصم:', 'sale.totalDiscount': 'إجمالي الخصم:', 'sale.grandNet': 'الصافي النهائي:',
        'ret.originalInvoice': 'الفاتورة الأصلية', 'common.selectClientFirst': '-- اختر العميل أولاً --',
        'ret.tickLines': 'أصناف الفاتورة — حدد ما تريد إرجاعه', 'ret.selectClientAndInv': 'اختر العميل والفاتورة لتحميل الأصناف.',
        'ret.returnNo': 'رقم المرتجع', 'ret.itemsToReturn': 'الأصناف المرتجعة (صافي الأسعار)', 'common.netPrice': 'السعر الصافي',
        'common.total': 'الإجمالي', 'ret.totalReturn': 'إجمالي المرتجع:',
        'pay.invoiceToPay': 'الفاتورة المطلوب سدادها', 'pay.receiptNo': 'رقم الإيصال', 'pay.amountToPay': 'المبلغ المدفوع',
        'stmt.selectInvoice': 'اختر الفاتورة', 'common.balance': 'الرصيد', 'stmt.invoiceLines': 'أصناف الفاتورة',
        'common.discPct': 'خصم%', 'common.src': 'المصدر', 'common.amount': 'المبلغ',
        'rep.sales': '📄 المبيعات', 'rep.balances': '📊 الأرصدة', 'rep.fromDate': 'من تاريخ', 'rep.toDate': 'إلى تاريخ',
        'rep.show': 'عرض', 'rep.selectDates': "اختر التواريخ واضغط 'عرض'",
        'rep.totalSales': 'إجمالي المبيعات', 'rep.totalBalance': 'إجمالي الرصيد', 'rep.totalBilled': 'إجمالي المفوتر', 'rep.outstanding': 'المستحق',
        'rep.col.date': 'التاريخ', 'rep.col.invoice': 'الفاتورة', 'rep.col.client': 'العميل', 'rep.col.total': 'الإجمالي',
        'rep.col.paid': 'المدفوع', 'rep.col.returns': 'المرتجعات', 'rep.col.balance': 'الرصيد',
        'rep.col.invoices': 'الفواتير', 'rep.col.totalBilled': 'إجمالي المفوتر', 'rep.col.collected': 'المحصل', 'rep.col.outstanding': 'المستحق',
        'saved.title': 'الحركات المحفوظة (بانتظار التصدير)', 'saved.hint': 'احذف أي خطأ قبل التصدير',
        'common.type': 'النوع', 'common.invNo': 'رقم الفاتورة',
        'btn.exportExcel': '💾 تصدير Excel', 'btn.clearAll': '🗑️ مسح الكل',
        'post.on': '☁️ النشر للسيرفر: مفعل', 'post.off': '📱 محلي فقط (Excel)',
        'btn.postSale': '💾 نشر الفاتورة للسيرفر', 'btn.localSale': '💾 حفظ الفاتورة (محلي)',
        'btn.postRet': '💾 نشر المرتجع للسيرفر', 'btn.localRet': '💾 حفظ المرتجع (محلي)',
        'btn.postPay': '💾 نشر الدفعة للسيرفر', 'btn.localPay': '💾 حفظ الدفعة (محلي)',
        'common.selectClient': '-- اختر العميل --', 'common.selectProduct': '-- اختر المنتج --',
        'common.selectInvoice': '-- اختر الفاتورة --', 'common.loading': 'جاري التحميل...',
        'common.noInvoices': '-- لا توجد فواتير --', 'common.noInvoicesFound': 'لا توجد فواتير.',
        'common.selectClientFirstMsg': 'اختر العميل أولاً.',
        'stmt.general': 'عام', 'stmt.localUnsynced': '📱 محلي (غير منشور)', 'stmt.server': '☁️ السيرفر',
        'stmt.generalTx': 'حركات عامة', 'stmt.generalNoLines': 'حركات عامة (لا توجد أصناف فاتورة)',
        'stmt.paymentAtInvoice': 'دفعة عند الفاتورة', 'stmt.noPayments': 'لا توجد مدفوعات', 'stmt.noReturns': 'لا توجد مرتجعات',
        'js.sale.fillHeader': 'أكمل بيانات الفاتورة وأضف أصناف.', 'js.sale.selectProduct': 'اختر منتجاً',
        'js.sale.qtyGtZero': 'الكمية يجب أن تكون أكبر من 0', 'js.sale.clearConfirm': 'مسح الفاتورة الحالية بالكامل؟',
        'js.postFailed': 'فشل النشر: ', 'js.alreadyPosted': 'تم النشر مسبقاً (', 'js.invoicePosted': 'تم نشر الفاتورة للسيرفر: ',
        'js.netErrorLocal': 'خطأ في الشبكة. سيتم الحفظ محلياً.',
        'js.ret.fill': 'أدخل رقم المرتجع واختر صنفاً واحداً على الأقل.',
        'js.ret.clearConfirm': 'مسح المرتجع الحالي بالكامل؟',
        'js.ret.posted': 'تم نشر المرتجع للسيرفر: ', 'js.ret.savedLocal': 'تم حفظ المرتجع محلياً وسيُصدَّر في Excel.',
        'js.pay.selectInv': 'اختر فاتورة وأدخل مبلغاً صحيحاً.',
        'js.pay.posted': 'تم نشر الدفعة للسيرفر.', 'js.pay.savedLocal': 'تم حفظ الدفعة محلياً وسيتم تصديرها في Excel.',
        'js.saved.deleted': 'حذف هذه الحركة المحفوظة؟ لا يمكن التراجع.',
        'js.saved.clearAll': 'مسح كل الحركات المحفوظة؟ لا يمكن التراجع.',
        'js.noDataExport': 'لا توجد بيانات للتصدير.', 'js.logoutConfirm': 'تسجيل الخروج؟',
        'js.err.emailPass': 'البريد وكلمة المرور مطلوبان.', 'js.err.invalid': 'بيانات الدخول غير صحيحة.',
        'js.err.noToken': 'السيرفر لم يُرجع رمز دخول. تحقق من MobileAuthController.',
        'js.err.network': 'تعذر الوصول للسيرفر. حاول مرة أخرى.',
        'js.sync.never': '🔄 لم تتم المزامنة', 'js.sync.syncing': '⏳ جاري المزامنة...', 'js.sync.ok': '✅ تمت المزامنة ',
        'js.sync.failed': '⚠️ فشلت المزامنة', 'js.sync.loginReq': '🔒 يلزم تسجيل الدخول', 'js.sync.timeout': '--',
        'js.rep.noData': 'لا توجد بيانات ', 'js.rep.serverOrLocal': 'على السيرفر أو محلياً', 'js.rep.localOnly': 'محلياً',
        'js.rep.forPeriod': ' لهذه الفترة.', 'js.rep.error': 'خطأ في التقارير: ',
        'js.ret.noLines': '<p class="text-muted small mb-0">اختر العميل والفاتورة لتحميل الأصناف.</p>',
        'js.ret.sold': 'مباع', 'js.ret.ret': 'مرتجع',
        'saved.badge': ' محفوظ'
    }
};

function t(key) {
    const dict = I18N[currentLang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
}

function toggleLanguage() {
    currentLang = currentLang === 'en' ? 'ar' : 'en';
    localStorage.setItem('salute_lang', currentLang);
    applyLanguage();
    updatePostModeUI();
    updateDiscountUI();
    renderCurrentSale();
    renderCurrentRet();
    renderSavedTable();
    renderReportTable();
    updateSyncBadge();
}

function applyLanguage() {
    const isAr = currentLang === 'ar';
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';

    const btn = document.getElementById('langToggleBtn');
    if (btn) btn.textContent = isAr ? 'English' : 'العربية';

    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const val = t(key);
        if (el.tagName === 'OPTION' || el.tagName === 'BUTTON' || el.tagName === 'SPAN' || el.tagName === 'LABEL' || el.tagName === 'DIV' || el.tagName === 'SMALL' || el.tagName === 'H6' || el.tagName === 'H5' || el.tagName === 'TD') {
            el.textContent = val;
        }
    });

    // Ensure reports initial placeholder translates
    if (!currentRep) {
        const errEl = document.getElementById('loginError');
        if (errEl && errEl.style.display !== 'none') errEl.textContent = '';
    }
}

// ============================================================
// AUTH HELPERS
// ============================================================
function authHeaders(extra = {}) {
    const token = localStorage.getItem('salute_token') || '';
    return Object.assign({ 'Authorization': 'Bearer ' + token }, extra);
}

function clearAuth() {
    localStorage.removeItem('salute_token');
    localStorage.removeItem('salute_rep_v2');
    currentRep = null;
    const login = document.getElementById('loginSection');
    const app = document.getElementById('appSection');
    const bar = document.getElementById('bottomBar');
    if (login) login.style.display = 'block';
    if (app) app.style.display = 'none';
    if (bar) bar.style.display = 'none';
}

function canPostToSystem() {
    return !!(currentRep && currentRep.canPostToSystem);
}

function updatePostModeUI() {
    const badge = document.getElementById('postModeBadge');
    const saleBtn = document.getElementById('saleSaveBtn');
    const retBtn = document.getElementById('retSaveBtn');
    const payBtn = document.getElementById('paySaveBtn');

    if (canPostToSystem()) {
        if (badge) {
            badge.className = 'badge bg-success';
            badge.innerText = t('post.on');
        }
        if (saleBtn) saleBtn.innerText = t('btn.postSale');
        if (retBtn) retBtn.innerText = t('btn.postRet');
        if (payBtn) payBtn.innerText = t('btn.postPay');
    } else {
        if (badge) {
            badge.className = 'badge bg-secondary';
            badge.innerText = t('post.off');
        }
        if (saleBtn) saleBtn.innerText = t('btn.localSale');
        if (retBtn) retBtn.innerText = t('btn.localRet');
        if (payBtn) payBtn.innerText = t('btn.localPay');
    }
}

// ============================================================
// STARTUP
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
    applyLanguage();

    const today = new Date().toISOString().split('T')[0];
    document.querySelectorAll('input[type="date"]').forEach(el => el.value = today);

    const firstDay = new Date();
    firstDay.setDate(1);
    if (document.getElementById('repFromDate')) document.getElementById('repFromDate').value = firstDay.toISOString().split('T')[0];
    if (document.getElementById('repToDate')) document.getElementById('repToDate').value = today;

    const saved = localStorage.getItem('salute_data_v2');
    if (saved) { try { loadData(JSON.parse(saved)); } catch (e) {} }

    savedTx = JSON.parse(localStorage.getItem('salute_saved_v2') || '[]');

    lastSyncTime = parseInt(localStorage.getItem('salute_last_sync') || '0');
    updateSyncBadge();
    loadSyncInterval();
    switchReportMode('sales');

    const savedRep = localStorage.getItem('salute_rep_v2');
    const token = localStorage.getItem('salute_token');
    if (savedRep && token) {
        try {
            currentRep = JSON.parse(savedRep);
            updatePostModeUI();
            await showApp();
        } catch (e) {
            clearAuth();
        }
    } else {
        clearAuth();
    }
});

// ============================================================
// SYNC LOGIC
// ============================================================
function loadSyncInterval() {
    const stored = parseInt(localStorage.getItem('salute_sync_interval') || '');
    syncIntervalMs = VALID_SYNC_INTERVALS.includes(stored) ? stored : DEFAULT_SYNC_INTERVAL_MS;
    const sel = document.getElementById('syncIntervalSelect');
    if (sel) sel.value = String(syncIntervalMs);
    scheduleSync();
}

function scheduleSync() {
    if (syncIntervalTimer) clearInterval(syncIntervalTimer);
    if (syncIntervalMs <= 0) return;
    syncIntervalTimer = setInterval(() => {
        if (document.visibilityState === 'visible' && navigator.onLine && currentRep) syncNow();
    }, syncIntervalMs);
}

function changeSyncInterval(value) {
    const parsed = parseInt(value);
    if (!VALID_SYNC_INTERVALS.includes(parsed)) return;
    syncIntervalMs = parsed;
    localStorage.setItem('salute_sync_interval', String(syncIntervalMs));
    scheduleSync();
}

async function syncNow() {
    const statusEl = document.getElementById('syncStatus');
    const connEl   = document.getElementById('connectionStatus');
    if (!statusEl || !connEl) return;

    if (!localStorage.getItem('salute_token')) {
        statusEl.innerHTML = t('js.sync.loginReq');
        statusEl.className = 'badge bg-warning text-dark';
        return;
    }

    statusEl.innerHTML = t('js.sync.syncing');
    statusEl.className = 'badge bg-info';

    try {
        const resp = await fetch(API_BASE, { cache: 'no-store', headers: authHeaders() });

        if (resp.status === 401 || resp.status === 403) {
            clearAuth();
            statusEl.innerHTML = t('js.sync.loginReq');
            statusEl.className = 'badge bg-warning text-dark';
            return;
        }

        if (!resp.ok) throw new Error('HTTP ' + resp.status);

        const contentType = resp.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            throw new Error('Server returned HTML/text instead of JSON (' + contentType + ')');
        }

        const data = await resp.json();
        if (!data || (data.error && !data.clients)) {
            throw new Error(data.error || 'Invalid response from server');
        }

        localStorage.setItem('salute_data_v2', JSON.stringify(data));
        loadData(data);
        refreshClientDropdowns();

        // Refresh permission + user info from server (Admin ON/OFF takes effect without logout)
        try {
            const meResp = await fetch(`${AUTH_BASE}/Me`, {
                headers: authHeaders(),
                cache: 'no-store'
            });
            if (meResp.ok) {
                const me = await meResp.json();
                if (currentRep) {
                    const newCanPost = !!me.canPostToSystem;
                    if (currentRep.canPostToSystem !== newCanPost ||
                        currentRep.supervisor !== (me.supervisor || '') ||
                        currentRep.name !== (me.fullName || currentRep.name)) {
                        currentRep.canPostToSystem = newCanPost;
                        currentRep.supervisor = me.supervisor || '';
                        if (me.fullName) currentRep.name = me.fullName;
                        localStorage.setItem('salute_rep_v2', JSON.stringify(currentRep));
                        updatePostModeUI();
                    }
                }
            }
        } catch (e) { /* ignore /Me failure */ }

        lastSyncTime = Date.now();
        localStorage.setItem('salute_last_sync', lastSyncTime.toString());

        statusEl.innerHTML = t('js.sync.ok') + relativeTime(lastSyncTime);
        statusEl.className = 'badge bg-success';
        connEl.className   = 'badge bg-success';
        connEl.innerText   = t('conn.online');
    } catch (err) {
        console.warn('Sync error:', err);
        statusEl.innerHTML = t('js.sync.failed');
        statusEl.className = 'badge bg-warning text-dark';
        connEl.className   = 'badge bg-warning text-dark';
        connEl.innerText   = t('conn.offline');
    }
}

function relativeTime(ts) {
    if (!ts) return t('js.sync.timeout');
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (currentLang === 'ar') {
        if (diff < 60) return diff + ' ث';
        if (diff < 3600) return Math.floor(diff / 60) + ' د';
        if (diff < 86400) return Math.floor(diff / 3600) + ' س';
        return Math.floor(diff / 86400) + ' ي';
    }
    if (diff < 60) return diff + 's ago';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
}

function updateSyncBadge() {
    const el = document.getElementById('syncStatus');
    if (!el) return;
    if (lastSyncTime) {
        el.innerHTML = (currentLang === 'ar' ? '🔄 مزامنة ' : '🔄 Synced ') + relativeTime(lastSyncTime);
        el.className = 'badge bg-success';
    } else {
        el.innerHTML = t('js.sync.never');
        el.className = 'badge bg-secondary';
    }
}

setInterval(() => {
    if (lastSyncTime && !document.hidden) {
        const el = document.getElementById('syncStatus');
        if (el && el.classList.contains('bg-success')) {
            el.innerHTML = (currentLang === 'ar' ? '🔄 مزامنة ' : '🔄 Synced ') + relativeTime(lastSyncTime);
        }
    }
}, 30000);

window.addEventListener('online', () => {
    const connEl = document.getElementById('connectionStatus');
    if (connEl) { connEl.className = 'badge bg-success'; connEl.innerText = t('conn.online'); }
    if (currentRep) syncNow();
});
window.addEventListener('offline', () => {
    const connEl = document.getElementById('connectionStatus');
    if (connEl) { connEl.className = 'badge bg-warning text-dark'; connEl.innerText = t('conn.offline'); }
});

function togglePassword() {
    const pwd = document.getElementById('loginPassword');
    const btn = document.getElementById('togglePasswordBtn');
    if (!pwd || !btn) return;

    if (pwd.type === 'password') {
        pwd.type = 'text';
        btn.textContent = '🙈';
        btn.title = 'Hide password';
    } else {
        pwd.type = 'password';
        btn.textContent = '👁️';
        btn.title = 'Show password';
    }
}

// ============================================================
// LOGIN / LOGOUT
// ============================================================
async function loginRep() {
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errEl    = document.getElementById('loginError');
    const btn      = document.getElementById('loginBtn');

    errEl.style.display = 'none';

    if (!email || !password) {
        errEl.textContent = t('js.err.emailPass');
        errEl.style.display = 'block';
        return;
    }

    btn.disabled = true;
    btn.textContent = t('login.signingIn');

    try {
        const resp = await fetch(`${AUTH_BASE}/Login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!resp.ok) {
            const body = await resp.json().catch(() => ({}));
            errEl.textContent = body.error || t('js.err.invalid');
            errEl.style.display = 'block';
            return;
        }

        const data = await resp.json();

        if (!data.token) {
            errEl.textContent = t('js.err.noToken');
            errEl.style.display = 'block';
            return;
        }

        localStorage.setItem('salute_token', data.token);

        currentRep = {
            email: data.email,
            name: data.fullName || data.email,
            supervisor: data.supervisor || '',
            canPostToSystem: !!data.canPostToSystem
        };
        localStorage.setItem('salute_rep_v2', JSON.stringify(currentRep));
        updatePostModeUI();

        await showApp();
    } catch (e) {
        errEl.textContent = t('js.err.network');
        errEl.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.textContent = t('login.signIn');
    }
}

async function logoutRep() {
    if (!confirm(t('js.logoutConfirm'))) return;

    try {
        await fetch(`${AUTH_BASE}/Logout`, {
            method: 'POST',
            headers: authHeaders()
        });
    } catch (e) {}

    clearAuth();
}

async function showApp() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('appSection').style.display = 'block';
    document.getElementById('bottomBar').style.display = 'flex';
    document.getElementById('lblRepName').innerText = currentRep.name;

    updateDiscountUI();
    updatePostModeUI();

    savedTx = JSON.parse(localStorage.getItem('salute_saved_v2') || '[]');
    renderSavedTable();

    await syncNow();
    refreshClientDropdowns();
}

// ============================================================
// DATA
// ============================================================
function updateDiscountUI() {
    const methodStr = discountMethod || "Sequential";

    const topBadge = document.getElementById('topDiscountBadge');
    if (topBadge) {
        const label = methodStr === "Additive" ? t('disc.methodAdditive') : t('disc.methodSequential');
        topBadge.innerText = t('method.prefix') + label;
        topBadge.className = methodStr === "Additive"
            ? "badge bg-warning text-dark"
            : "badge bg-info text-dark";
    }

    const bannerSpan = document.getElementById('bannerDiscountMethod');
    const bannerDiv  = document.getElementById('divDiscountMethod');
    if (bannerSpan) {
        if (methodStr === "Additive") {
            bannerSpan.innerText = t('disc.methodAdditive');
            if (bannerDiv) bannerDiv.className = "alert alert-warning py-2 mb-2 text-center text-dark fw-bold";
        } else {
            bannerSpan.innerText = t('disc.methodSequential');
            if (bannerDiv) bannerDiv.className = "alert alert-primary py-2 mb-2 text-center fw-bold";
        }
    }
}

function loadData(data) {
    if (!data) data = {};
    allClients   = Array.isArray(data.clients)      ? data.clients      : [];
    allProducts  = Array.isArray(data.products)     ? data.products     : [];
    allStores    = Array.isArray(data.stores)       ? data.stores       : [];
    priceHistory = Array.isArray(data.priceHistory) ? data.priceHistory : [];

    discountMethod = data.discountMethod || "Sequential";
    updateDiscountUI();

    const prodHtml = `<option value="">${t('common.selectProduct')}</option>` + allProducts.map(p =>
        `<option value="${p.name}" data-id="${p.id || 0}" data-code="${p.code}" data-price="${p.price}" data-cost="${p.cost}">${p.name}</option>`
    ).join('');
    ['saleProduct', 'retProduct'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = prodHtml;
    });
}

function refreshClientDropdowns() {
    const clientHtml = `<option value="">${t('common.selectClient')}</option>` + allClients.map(c =>
        `<option value="${c.name}" data-id="${c.id || ''}" data-code="${c.code || ''}" data-ar="${c.arabicName || ''}" data-area="${c.areaName || ''}" data-city="${c.cityName || ''}">${c.name}</option>`
    ).join('');

    ['saleClient', 'retClient', 'payClient', 'stmtClient'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = clientHtml;
    });
}

function getStoreAreaCity(storeId) {
    if (!storeId) return { area: '', city: '' };
    const store = allStores.find(s => String(s.id) === String(storeId));
    return store ? { area: store.area || '', city: store.city || '' } : { area: '', city: '' };
}

function autoSelectStore() {
    const clientSel = document.getElementById('saleClient');
    const cOpt = clientSel.options[clientSel.selectedIndex];
    const areaName = (cOpt.getAttribute('data-area') || '').trim().toLowerCase();
    const cityName = (cOpt.getAttribute('data-city') || '').trim().toLowerCase();
    const storeSel = document.getElementById('saleStore');

    if (!clientSel.value) {
        storeSel.innerHTML = `<option value="">${t('common.selectClientFirst')}</option>`;
        return;
    }

    let matchedStores = allStores.filter(s => s.type === 'SUB'    && (s.city || '').trim().toLowerCase() === cityName && cityName !== '');
    if (matchedStores.length === 0) matchedStores = allStores.filter(s => s.type === 'PARENT' && (s.area || '').trim().toLowerCase() === areaName && areaName !== '');
    if (matchedStores.length === 0) matchedStores = allStores.filter(s => s.type === 'MAIN');
    if (matchedStores.length === 0) matchedStores = allStores;

    if (matchedStores.length > 0) {
        storeSel.innerHTML = matchedStores.map(store =>
            `<option value="${store.id}" data-area="${store.area || ''}" data-city="${store.city || ''}">${store.name}</option>`
        ).join('');
    } else {
        storeSel.innerHTML = `<option value="">-- No stores available --</option>`;
    }
}

function updatePrice(prefix) {
    const select = document.getElementById(prefix + 'Product');
    if (!select || !select.value) return;
    const prodName = select.value;
    const saleDate = new Date(document.getElementById(prefix + 'Date').value);
    let validPrice = parseFloat(select.options[select.selectedIndex].getAttribute('data-price')) || 0;

    const histories = priceHistory.filter(h => h.productName === prodName && h.salesPrice > 0);
    const validHist = histories.filter(h => new Date(h.startDate) <= saleDate)
                               .sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

    if (validHist.length > 0) validPrice = validHist[0].salesPrice;
    document.getElementById(prefix + 'Price').value = validPrice;
}

// ============================================================
// SALES
// ============================================================
function addLineToInvoice() {
    const prodSel = document.getElementById('saleProduct');
    if (!prodSel.value) return alert(t('js.sale.selectProduct'));

    const pOpt = prodSel.options[prodSel.selectedIndex];
    const qty  = parseFloat(document.getElementById('saleQty').value) || 0;
    const price = parseFloat(document.getElementById('salePrice').value) || 0;
    const reg  = parseFloat(document.getElementById('saleReg').value) || 0;
    const cash = parseFloat(document.getElementById('saleCash').value) || 0;
    const add  = parseFloat(document.getElementById('saleAdd').value) || 0;

    if (qty <= 0) return alert(t('js.sale.qtyGtZero'));

    const gross = qty * price;
    let netPrice = gross;

    if (discountMethod === "Additive") {
        netPrice = gross * (1 - ((reg + cash + add) / 100));
    } else {
        netPrice = gross * (1 - reg / 100) * (1 - cash / 100) * (1 - add / 100);
    }

    netPrice = Math.round(netPrice * 100) / 100;
    const discountAmount = Math.round((gross - netPrice) * 100) / 100;

    currentSale.lines.push({
        product: prodSel.value,
        productId: parseInt(pOpt.getAttribute('data-id')) || 0,
        productCode: pOpt.getAttribute('data-code'),
        cost: parseFloat(pOpt.getAttribute('data-cost')) || 0,
        qty, price,
        regDisc: reg, cashDisc: cash, addDisc: add,
        disc: (reg + cash + add), netPrice, total: netPrice
    });

    currentSale.gross    = Math.round((currentSale.gross + gross) * 100) / 100;
    currentSale.discount = Math.round((currentSale.discount + discountAmount) * 100) / 100;
    currentSale.total    = Math.round((currentSale.total + netPrice) * 100) / 100;

    renderCurrentSale();

    document.getElementById('saleProduct').value = '';
    document.getElementById('saleQty').value  = 1;
    document.getElementById('salePrice').value = 0;
    document.getElementById('saleReg').value  = 0;
    document.getElementById('saleCash').value = 0;
    document.getElementById('saleAdd').value  = 0;

    document.getElementById('saleProduct').focus();
}

function renderCurrentSale() {
    const tbody = document.getElementById('currentSaleLines');
    if (!tbody) return;
    tbody.innerHTML = currentSale.lines.map((l, index) => `
        <tr>
            <td style="max-width: 80px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${l.product}</td>
            <td class="text-center">${l.qty}</td>
            <td class="text-end">${l.price.toFixed(2)}</td>
            <td class="text-center text-danger">${l.disc}%</td>
            <td class="text-end fw-bold">${l.netPrice.toFixed(2)}</td>
            <td class="text-end"><button class="btn btn-sm text-danger p-0" onclick="removeCurrentSaleLine(${index})">✖</button></td>
        </tr>
    `).join('');

    document.getElementById('currentSaleGross').innerText    = currentSale.gross.toFixed(2);
    document.getElementById('currentSaleDiscount').innerText = currentSale.discount.toFixed(2);
    document.getElementById('currentSaleTotal').innerText    = currentSale.total.toFixed(2);
}

function removeCurrentSaleLine(index) {
    const removed = currentSale.lines.splice(index, 1)[0];
    const gross    = removed.qty * removed.price;
    const discount = Math.round((gross - removed.netPrice) * 100) / 100;

    currentSale.gross    = Math.round((currentSale.gross - gross) * 100) / 100;
    currentSale.discount = Math.round((currentSale.discount - discount) * 100) / 100;
    currentSale.total    = Math.round((currentSale.total - removed.netPrice) * 100) / 100;
    renderCurrentSale();
}

function clearCurrentSale() {
    if (confirm(t('js.sale.clearConfirm'))) {
        currentSale = { lines: [], gross: 0, discount: 0, total: 0 };
        renderCurrentSale();
        document.getElementById('saleInvoice').value = '';
        document.getElementById('saleClient').value = '';
        document.getElementById('salePaid').value = 0;
    }
}

async function saveSaleInvoice() {
    const inv = document.getElementById('saleInvoice').value.trim();
    const clientSel = document.getElementById('saleClient');
    const storeSel  = document.getElementById('saleStore');
    if (!inv || !clientSel.value || !storeSel.value || currentSale.lines.length === 0)
        return alert(t('js.sale.fillHeader'));

    const cOpt = clientSel.options[clientSel.selectedIndex];
    const clientId = parseInt(cOpt.getAttribute('data-id')) || 0;
    const storeAreaCity = getStoreAreaCity(storeSel.value);
    const paidVal = parseFloat(document.getElementById('salePaid').value) || 0;
    const payType = document.getElementById('salePayType').value;

    // If user has permission & is online → post directly to system
    if (canPostToSystem() && navigator.onLine) {
        const payload = {
            clientId,
            clientName: clientSel.value,
            storeId: parseInt(storeSel.value) || 0,
            invoiceNo: inv,
            date: document.getElementById('saleDate').value,
            payType,
            discountMethod: discountMethod,
            amountPaid: paidVal,
            lines: currentSale.lines.map(l => ({
                productId: l.productId,
                quantity: l.qty,
                price: l.price,
                regDiscount: l.regDisc || 0,
                cashDiscount: l.cashDisc || 0,
                addDiscount: l.addDisc || 0
            }))
        };

        try {
            const resp = await fetch(`${API_BASE}/PostSale`, {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(payload)
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                alert(t('js.postFailed') + (data.error || resp.status));
                return;
            }

            currentSale = { lines: [], gross: 0, discount: 0, total: 0 };
            renderCurrentSale();
            document.getElementById('saleInvoice').value = '';
            document.getElementById('saleClient').value = '';
            document.getElementById('salePaid').value = 0;

            alert(data.alreadyPosted
                ? t('js.alreadyPosted') + data.invoiceNumber + ")."
                : t('js.invoicePosted') + data.invoiceNumber);

            await syncNow();
            return;
        } catch (e) {
            alert(t('js.netErrorLocal'));
        }
    }

    // Fallback: local + Excel
    savedTx.push({
        type: 'Sale', invoiceNo: inv, date: document.getElementById('saleDate').value,
        client: clientSel.value, clientCode: cOpt.getAttribute('data-code'), clientAr: cOpt.getAttribute('data-ar'),
        governorate: cOpt.getAttribute('data-area'), region: cOpt.getAttribute('data-city'),
        storeId: storeSel.value, storeArea: storeAreaCity.area, storeCity: storeAreaCity.city,
        payType: payType,
        paid: 0,
        total: currentSale.total, lines: currentSale.lines.map(l => ({ ...l }))
    });

    if (paidVal > 0) {
        savedTx.push({
            type: 'Payment',
            invoiceNo: inv,
            originalInvoiceNo: inv,
            invoiceTotal: currentSale.total,
            date: document.getElementById('saleDate').value,
            client: clientSel.value, clientCode: cOpt.getAttribute('data-code'), clientAr: cOpt.getAttribute('data-ar'),
            governorate: cOpt.getAttribute('data-area'), region: cOpt.getAttribute('data-city'),
            total: paidVal,
            payType: payType,
            lines: []
        });
    }

    currentSale = { lines: [], gross: 0, discount: 0, total: 0 };
    renderCurrentSale();
    document.getElementById('saleInvoice').value = '';
    document.getElementById('saleClient').value = '';
    document.getElementById('salePaid').value = 0;

    saveAndRender();
}

// ============================================================
// RETURNS
// ============================================================
async function loadClientInvoices() {
    const clientSel = document.getElementById('retClient');
    const clientName = clientSel.value;
    const invSelect = document.getElementById('retInvoiceSelect');
    invSelect.innerHTML = `<option value="">${t('common.loading')}</option>`;

    if (!clientName) {
        document.getElementById('retInvoiceLines').innerHTML = `<p class="text-muted small mb-0">${t('common.selectClientFirstMsg')}</p>`;
        return;
    }

    const clientId = clientSel.options[clientSel.selectedIndex].getAttribute('data-id');
    let serverInvoices = [];

    if (navigator.onLine && clientId) {
        try {
            const url = new URL(`${API_BASE}/ClientInvoices`);
            url.searchParams.append("clientId", clientId);

            const resp = await fetch(url.toString(), { headers: authHeaders() });
            if (resp.ok) serverInvoices = await resp.json();
        } catch (e) {}
    }

    allInvoices = [...serverInvoices];

    const localSales = savedTx.filter(t => t.type === 'Sale' && t.client === clientName);
    localSales.forEach(ls => {
        if (!allInvoices.find(si => si.invoiceNumber === ls.invoiceNo)) {
            allInvoices.push({
                id: 'local_' + ls.invoiceNo, invoiceNumber: ls.invoiceNo, date: ls.date, total: ls.total,
                lines: ls.lines.map(l => ({
                    productName: l.product, productId: l.productId || 0, productCode: l.productCode, qty: l.qty,
                    price: l.price, netPrice: l.netPrice, disc: l.disc, cost: l.cost
                })),
                isLocal: true
            });
        }
    });

    if (allInvoices.length === 0) {
        invSelect.innerHTML = `<option value="">${t('common.noInvoices')}</option>`;
        document.getElementById('retInvoiceLines').innerHTML = `<p class="text-danger small mb-0">${t('common.noInvoicesFound')}</p>`;
        return;
    }

    invSelect.innerHTML = `<option value="">${t('common.selectInvoice')}</option>`;
    allInvoices.forEach((inv, idx) => {
        invSelect.innerHTML += `<option value="${idx}">${inv.invoiceNumber} · ${inv.date} · ${inv.total.toFixed(2)}</option>`;
    });

    document.getElementById('retInvoiceLines').innerHTML = `<p class="text-muted small mb-0">${t('ret.selectClientAndInv')}</p>`;
    currentRet = { lines: [], total: 0 };
    renderCurrentRet();
}

function loadInvoiceLines() {
    const invIdx = document.getElementById('retInvoiceSelect').value;
    if (invIdx === '') return;

    const inv = allInvoices[parseInt(invIdx)];
    if (!inv) return;

    let html = `<table class="table table-sm mb-0"><thead><tr><th style="width:28px"></th><th>${t('common.product')}</th><th class="text-center">${t('js.ret.sold')}</th><th class="text-center">${t('js.ret.ret')}</th><th class="text-end">${t('common.netPrice')}</th></tr></thead><tbody>`;
    inv.lines.forEach((line, i) => {
        const actualNetPrice = line.netPrice !== undefined && line.netPrice > 0 ? line.netPrice : line.price;

        html += `<tr>
            <td><input type="checkbox" class="form-check-input ret-line-check" data-idx="${i}" onchange="updateRetLineTotal()"></td>
            <td style="font-size:11px">${line.productName}</td>
            <td class="text-center">${line.qty}</td>
            <td class="text-center"><input type="number" class="form-control form-control-sm ret-line-qty text-center" data-idx="${i}" value="${line.qty}" min="0" max="${line.qty}" style="width:50px; padding:2px;" onchange="updateRetLineTotal()"></td>
            <td class="text-end fw-bold">${actualNetPrice.toFixed(2)}</td>
        </tr>`;
    });
    html += '</tbody></table>';

    const wrap = document.getElementById('retInvoiceLines');
    wrap.innerHTML = html;
    wrap.dataset.invIdx = invIdx;

    document.getElementById('retReturnNo').value = 'RET-' + inv.invoiceNumber;
    document.getElementById('retDate').value = new Date().toISOString().split('T')[0];
    updateRetLineTotal();
}

function updateRetLineTotal() {
    const wrap = document.getElementById('retInvoiceLines');
    const invIdx = wrap.dataset.invIdx;
    if (invIdx === undefined) return;

    const inv = allInvoices[parseInt(invIdx)];
    if (!inv) return;

    currentRet = { lines: [], total: 0 };
    document.querySelectorAll('.ret-line-check').forEach(cb => {
        if (!cb.checked) return;
        const idx = parseInt(cb.dataset.idx);
        const line = inv.lines[idx];
        const qtyInput = document.querySelector(`.ret-line-qty[data-idx="${idx}"]`);
        let qty = parseFloat(qtyInput.value) || 0;
        if (qty <= 0) return;
        if (qty > line.qty) { qty = line.qty; qtyInput.value = line.qty; }

        const actualNetPrice = line.netPrice !== undefined && line.netPrice > 0 ? line.netPrice : line.price;
        const lineTotal = Math.round(qty * actualNetPrice * 100) / 100;

        let pCode = line.productCode;
        let pId   = line.productId || 0;
        if (!pCode || !pId) {
            const pObj = allProducts.find(p => p.name === line.productName);
            if (pObj) { pCode = pCode || pObj.code; pId = pId || pObj.id; }
        }

        currentRet.lines.push({
            productName: line.productName, productId: pId, productCode: pCode,
            cost: line.cost, qty: qty, price: actualNetPrice, total: lineTotal
        });
        currentRet.total = Math.round((currentRet.total + lineTotal) * 100) / 100;
    });

    renderCurrentRet();
}

function renderCurrentRet() {
    const tbody = document.getElementById('currentRetLines');
    if (!tbody) return;
    tbody.innerHTML = currentRet.lines.map((l, index) => `
        <tr>
            <td style="max-width: 80px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${l.productName}</td>
            <td class="text-center">${l.qty}</td>
            <td class="text-end">${l.price.toFixed(2)}</td>
            <td class="text-end fw-bold text-danger">${l.total.toFixed(2)}</td>
            <td class="text-end"><button class="btn btn-sm text-danger p-0" onclick="removeCurrentRetLine(${index})">✖</button></td>
        </tr>
    `).join('');
    document.getElementById('currentRetTotal').innerText = currentRet.total.toFixed(2);
}

function removeCurrentRetLine(index) {
    const removedLine = currentRet.lines.splice(index, 1)[0];
    currentRet.total = Math.round((currentRet.total - removedLine.total) * 100) / 100;
    renderCurrentRet();
}

function clearCurrentRet(silent) {
    if (!silent && !confirm(t('js.ret.clearConfirm'))) return;
    currentRet = { lines: [], total: 0 };
    renderCurrentRet();
    document.getElementById('retReturnNo').value = '';
    document.getElementById('retInvoiceSelect').value = '';
    document.getElementById('retInvoiceLines').innerHTML = `<p class="text-muted small mb-0">${t('ret.selectClientAndInv')}</p>`;
}

async function saveReturn() {
    const returnNo = document.getElementById('retReturnNo').value.trim();
    const clientSel = document.getElementById('retClient');
    const clientName = clientSel.value;
    const invIdx = document.getElementById('retInvoiceLines').dataset.invIdx;

    if (!returnNo || !clientName || !invIdx || currentRet.lines.length === 0) {
        return alert(t('js.ret.fill'));
    }

    const originalInv = allInvoices[parseInt(invIdx)];
    const cOpt = clientSel.options[clientSel.selectedIndex];
    const clientId = parseInt(cOpt.getAttribute('data-id')) || 0;

    if (canPostToSystem() && navigator.onLine) {
        const payload = {
            clientId,
            clientName,
            storeId: originalInv.storeId || 0,
            returnNumber: returnNo,
            returnDate: document.getElementById('retDate').value,
            originalSaleId: originalInv.isLocal ? 0 : (originalInv.id || 0),
            items: currentRet.lines.map(l => ({
                productId: l.productId,
                quantity: l.qty,
                price: l.price,
                cost: l.cost
            }))
        };

        try {
            const resp = await fetch(`${API_BASE}/PostReturn`, {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(payload)
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                alert(t('js.postFailed') + (data.error || resp.status));
                return;
            }
            clearCurrentRet(true);
            alert(t('js.ret.posted') + (data.returnNumber || returnNo));
            await syncNow();
            return;
        } catch (e) {
            alert(t('js.netErrorLocal'));
        }
    }

    savedTx.push({
        type: 'Return', invoiceNo: returnNo, originalInvoiceNo: originalInv.invoiceNumber,
        date: document.getElementById('retDate').value, client: clientName,
        clientCode: cOpt.getAttribute('data-code'), clientAr: cOpt.getAttribute('data-ar'),
        governorate: cOpt.getAttribute('data-area'), region: cOpt.getAttribute('data-city'),
        total: currentRet.total, lines: currentRet.lines.map(l => ({ ...l }))
    });

    clearCurrentRet(true);
    saveAndRender();
    alert(t('js.ret.savedLocal'));
}

// ============================================================
// PAYMENTS
// ============================================================
async function loadPaymentInvoices() {
    const clientSel = document.getElementById('payClient');
    const clientName = clientSel.value;
    const invSelect = document.getElementById('payInvoiceSelect');

    invSelect.innerHTML = `<option value="">${t('common.loading')}</option>`;
    document.getElementById('payAmount').value = 0;

    if (!clientName) {
        invSelect.innerHTML = `<option value="">${t('common.selectClientFirst')}</option>`;
        return;
    }

    const clientId = clientSel.options[clientSel.selectedIndex].getAttribute('data-id');
    let serverInvoices = [];

    if (navigator.onLine && clientId) {
        try {
            const url = new URL(`${API_BASE}/ClientInvoices`);
            url.searchParams.append("clientId", clientId);

            const resp = await fetch(url.toString(), { headers: authHeaders() });
            if (resp.ok) serverInvoices = await resp.json();
        } catch (e) {}
    }

    let allClientInvoices = [...serverInvoices];

    const localSales = savedTx.filter(t => t.type === 'Sale' && t.client === clientName);
    localSales.forEach(ls => {
        if (!allClientInvoices.find(si => si.invoiceNumber === ls.invoiceNo)) {
            allClientInvoices.push({
                id: 'local_' + ls.invoiceNo, invoiceNumber: ls.invoiceNo, date: ls.date, total: ls.total, isLocal: true
            });
        }
    });

    if (allClientInvoices.length === 0) {
        invSelect.innerHTML = `<option value="">${t('common.noInvoices')}</option>`;
        return;
    }

    invSelect.innerHTML = `<option value="">${t('common.selectInvoice')}</option>`;
    allClientInvoices.forEach((inv) => {
        invSelect.innerHTML += `<option value="${inv.invoiceNumber}" data-total="${inv.total}">${inv.invoiceNumber} · ${inv.date} · ${inv.total.toFixed(2)}</option>`;
    });
}

function calculateRemainingPayment() {
    const invSelect = document.getElementById('payInvoiceSelect');
    const invNo = invSelect.value;
    const amountInput = document.getElementById('payAmount');

    if (!invNo) {
        amountInput.value = 0;
        return;
    }

    const invTotal = parseFloat(invSelect.options[invSelect.selectedIndex].getAttribute('data-total')) || 0;

    let totalReturns = 0;
    savedTx.filter(t => t.type === 'Return' && t.originalInvoiceNo === invNo).forEach(r => {
        totalReturns += r.total;
    });

    let totalPaid = 0;
    savedTx.filter(t => t.type === 'Payment' && t.originalInvoiceNo === invNo).forEach(p => {
        totalPaid += p.total;
    });

    let remaining = invTotal - totalReturns - totalPaid;
    if (remaining < 0) remaining = 0;

    amountInput.value = remaining.toFixed(2);
}

async function savePayment() {
    const invSelect = document.getElementById('payInvoiceSelect');
    const inv = invSelect.value;
    const clientSel = document.getElementById('payClient');
    const amount = parseFloat(document.getElementById('payAmount').value);

    if (!inv || !clientSel.value || !amount || amount <= 0) {
        return alert(t('js.pay.selectInv'));
    }

    const cOpt = clientSel.options[clientSel.selectedIndex];
    const clientId = parseInt(cOpt.getAttribute('data-id')) || 0;
    const invTotal = parseFloat(invSelect.options[invSelect.selectedIndex].getAttribute('data-total')) || 0;
    const receipt = document.getElementById('payInvoice').value.trim() || ('PAY-' + inv);

    if (canPostToSystem() && navigator.onLine) {
        const payload = {
            clientId,
            clientName: clientSel.value,
            paymentDate: document.getElementById('payDate').value,
            amount,
            receiptNumber: receipt
        };

        try {
            const resp = await fetch(`${API_BASE}/PostPayment`, {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(payload)
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                alert(t('js.postFailed') + (data.error || resp.status));
                return;
            }
            clearPaymentForm();
            alert(t('js.pay.posted'));
            await syncNow();
            return;
        } catch (e) {
            alert(t('js.netErrorLocal'));
        }
    }

    savedTx.push({
        type: 'Payment',
        invoiceNo: receipt,
        originalInvoiceNo: inv,
        invoiceTotal: invTotal,
        date: document.getElementById('payDate').value,
        client: clientSel.value, clientCode: cOpt.getAttribute('data-code'), clientAr: cOpt.getAttribute('data-ar'),
        governorate: cOpt.getAttribute('data-area'), region: cOpt.getAttribute('data-city'),
        total: amount, lines: []
    });

    clearPaymentForm();
    saveAndRender();
    alert(t('js.pay.savedLocal'));
}

function clearPaymentForm() {
    document.getElementById('payAmount').value = 0;
    document.getElementById('payInvoice').value = '';
    document.getElementById('payClient').value = '';
    document.getElementById('payInvoiceSelect').innerHTML = `<option value="">${t('common.selectClientFirst')}</option>`;
}

// ============================================================
// STATEMENT
// ============================================================
async function loadStatementClient() {
    const clientSel = document.getElementById('stmtClient');
    if (!clientSel || !clientSel.value) return;

    const clientName = clientSel.value;
    const clientId = clientSel.options[clientSel.selectedIndex].getAttribute('data-id');

    const invSelect = document.getElementById('stmtInvoice');
    invSelect.innerHTML = `<option value="">${t('common.loading')}</option>`;
    document.getElementById('stmtDetails').style.display = 'none';

    let serverData = { invoices: [], payments: [], returns: [] };
    if (navigator.onLine && clientId) {
        try {
            const url = new URL(`${API_BASE}/ClientStatement`);
            url.searchParams.append("clientId", clientId);

            const resp = await fetch(url.toString(), { headers: authHeaders() });
            if (resp.ok) serverData = await resp.json();
        } catch (e) { console.warn("Failed to fetch server statement", e); }
    }

    const localInvoices = savedTx.filter(t => t.type === 'Sale' && t.client === clientName).map(s => ({
        id: 'local_' + s.invoiceNo,
        invoiceNumber: s.invoiceNo,
        date: s.date,
        total: s.total,
        amountPaid: 0,
        lines: s.lines.map(l => ({ productName: l.product, qty: l.qty, price: l.price, disc: l.disc, netPrice: l.netPrice, total: l.netPrice })),
        isLocal: true
    }));

    const localPayments = savedTx.filter(t => t.type === 'Payment' && t.client === clientName).map(p => ({
        id: 'local_' + p.invoiceNo,
        reference: p.originalInvoiceNo,
        date: p.date,
        amount: p.total,
        isLocal: true
    }));

    const localReturns = savedTx.filter(t => t.type === 'Return' && t.client === clientName).map(r => ({
        id: 'local_' + r.invoiceNo,
        originalInvoiceNo: r.originalInvoiceNo,
        returnNumber: r.invoiceNo,
        date: r.date,
        amount: r.total,
        isLocal: true
    }));

    currentStatementData = {
        invoices: [...(serverData.invoices || []), ...localInvoices],
        payments: [...(serverData.payments || []), ...localPayments],
        returns:  [...(serverData.returns  || []), ...localReturns]
    };

    currentStatementData.invoices.sort((a,b) => new Date(b.date) - new Date(a.date));

    if (currentStatementData.invoices.length === 0) {
        if (currentStatementData.payments.length > 0 || currentStatementData.returns.length > 0) {
            currentStatementData.invoices.push({
                id: 'synthetic',
                invoiceNumber: t('stmt.generalTx'),
                date: new Date().toISOString().split('T')[0],
                total: 0,
                amountPaid: 0,
                lines: [],
                isLocal: false
            });
        } else {
            invSelect.innerHTML = `<option value="">${t('common.noInvoices')}</option>`;
            return;
        }
    }

    invSelect.innerHTML = `<option value="">${t('common.selectInvoice')}</option>`;
    currentStatementData.invoices.forEach((inv, idx) => {
        const badge = inv.isLocal ? '📱' : '☁️';
        invSelect.innerHTML += `<option value="${idx}">${badge} ${inv.invoiceNumber} · ${inv.date} · ${inv.total.toFixed(2)}</option>`;
    });
}

function renderInvoiceStatement() {
    const invIdx = document.getElementById('stmtInvoice').value;
    if (invIdx === '') {
        document.getElementById('stmtDetails').style.display = 'none';
        return;
    }

    const inv = currentStatementData.invoices[parseInt(invIdx)];
    if (!inv) return;

    document.getElementById('stmtDetails').style.display = 'block';

    document.getElementById('stmtInvNo').innerText = inv.invoiceNumber;
    document.getElementById('stmtInvDate').innerText = inv.date;

    const isGeneral = inv.invoiceNumber === 'General Transactions' || inv.id === 'synthetic';

    const sourceBadge = isGeneral
        ? `<span class="badge bg-secondary">${t('stmt.general')}</span>`
        : inv.isLocal
            ? `<span class="badge bg-warning text-dark">${t('stmt.localUnsynced')}</span>`
            : `<span class="badge bg-success">${t('stmt.server')}</span>`;
    document.getElementById('stmtInvSource').innerHTML = sourceBadge;

    const linesTbody = document.getElementById('stmtInvLines');
    linesTbody.innerHTML = '';

    if (isGeneral) {
        linesTbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">${t('stmt.generalNoLines')}</td></tr>`;
    } else {
        inv.lines.forEach(l => {
            linesTbody.innerHTML += `<tr>
                <td>${l.productName}</td>
                <td class="text-end">${l.qty}</td>
                <td class="text-end">${l.price.toFixed(2)}</td>
                <td class="text-end">${(l.disc || 0)}%</td>
                <td class="text-end text-primary fw-bold">${(l.netPrice || l.total || 0).toFixed(2)}</td>
                <td>${inv.isLocal ? '📱' : '☁️'}</td>
            </tr>`;
        });
    }

    const invPayments = isGeneral
        ? currentStatementData.payments
        : currentStatementData.payments.filter(p => p.reference && p.reference.includes(inv.invoiceNumber));

    const payTbody = document.getElementById('stmtInvPayments');
    payTbody.innerHTML = '';

    let totalPaid = inv.amountPaid || 0;
    let hasInitialPayment = totalPaid > 0;

    if (hasInitialPayment && !isGeneral) {
        payTbody.innerHTML += `<tr>
            <td>${inv.date}</td>
            <td>${t('stmt.paymentAtInvoice')}</td>
            <td class="text-end text-success">${totalPaid.toFixed(2)}</td>
            <td>${inv.isLocal ? '📱' : '☁️'}</td>
        </tr>`;
    }

    invPayments.forEach(p => {
        payTbody.innerHTML += `<tr>
            <td>${p.date}</td>
            <td>${p.reference || 'N/A'}</td>
            <td class="text-end text-success">${p.amount.toFixed(2)}</td>
            <td>${p.isLocal ? '📱' : '☁️'}</td>
        </tr>`;
        totalPaid += p.amount;
    });

    if (!hasInitialPayment && invPayments.length === 0) {
        payTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">${t('stmt.noPayments')}</td></tr>`;
    }

    const invReturns = isGeneral
        ? currentStatementData.returns
        : currentStatementData.returns.filter(r => r.originalInvoiceNo === inv.invoiceNumber);

    const retTbody = document.getElementById('stmtInvReturns');
    retTbody.innerHTML = '';
    let totalReturns = 0;
    invReturns.forEach(r => {
        retTbody.innerHTML += `<tr>
            <td>${r.date}</td>
            <td>${r.returnNumber}</td>
            <td class="text-end text-danger">${r.amount.toFixed(2)}</td>
            <td>${r.isLocal ? '📱' : '☁️'}</td>
        </tr>`;
        totalReturns += r.amount;
    });
    if (invReturns.length === 0) {
        retTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">${t('stmt.noReturns')}</td></tr>`;
    }

    let balance = 0;
    if (!isGeneral) {
        balance = inv.total - totalPaid - totalReturns;
        document.getElementById('stmtInvTotal').innerText = inv.total.toFixed(2);
    } else {
        balance = totalReturns - totalPaid;
        document.getElementById('stmtInvTotal').innerText = "0.00";
    }

    const balEl = document.getElementById('stmtInvBalance');
    balEl.innerText = balance.toFixed(2);
    if (balance > 0) {
        balEl.className = 'fw-bold text-danger';
    } else {
        balEl.className = 'fw-bold text-success';
    }
}

// ============================================================
// REPORTS
// ============================================================
function switchReportMode(mode) {
    currentReportMode = mode;
    const thead = document.getElementById('reportTableHead');

    if (mode === 'sales') {
        thead.innerHTML = `
            <tr>
                <th>${t('rep.col.date')}</th>
                <th>${t('rep.col.invoice')}</th>
                <th>${t('rep.col.client')}</th>
                <th class="text-end">${t('rep.col.total')}</th>
                <th class="text-end">${t('rep.col.paid')}</th>
                <th class="text-end">${t('rep.col.returns')}</th>
                <th class="text-end" style="color: #dc3545;">${t('rep.col.balance')}</th>
            </tr>`;
        document.getElementById('lblCard1').innerText = t('rep.totalSales');
        document.getElementById('lblCard2').innerText = t('rep.totalBalance');
    } else {
        thead.innerHTML = `
            <tr>
                <th>${t('rep.col.client')}</th>
                <th class="text-center">${t('rep.col.invoices')}</th>
                <th class="text-end">${t('rep.col.totalBilled')}</th>
                <th class="text-end">${t('rep.col.collected')}</th>
                <th class="text-end">${t('rep.col.returns')}</th>
                <th class="text-end" style="color: #dc3545;">${t('rep.col.outstanding')}</th>
            </tr>`;
        document.getElementById('lblCard1').innerText = t('rep.totalBilled');
        document.getElementById('lblCard2').innerText = t('rep.outstanding');
    }

    renderReportTable();
}

async function loadMyReports() {
    const tbody = document.getElementById('reportLines');
    const fromDate = document.getElementById('repFromDate').value;
    const toDate   = document.getElementById('repToDate').value;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-3"><div class="spinner-border spinner-border-sm text-primary"></div> ${t('common.loading')}</td></tr>`;
    document.getElementById('reportSummary').style.display = 'none';

    let data = { sales: [], payments: [], returns: [], openingBalances: {} };
    let online = navigator.onLine;
    let serverError = '';

    if (online) {
        try {
            let url = `${API_BASE}/RepData`;
            const params = [];
            if (fromDate) params.push(`from=${encodeURIComponent(fromDate)}`);
            if (toDate)   params.push(`to=${encodeURIComponent(toDate)}`);
            if (params.length) url += '?' + params.join('&');

            const response = await fetch(url, { headers: authHeaders(), cache: 'no-store' });

            if (response.status === 401) {
                clearAuth();
                return;
            }

            if (response.ok) {
                data = await response.json();
            } else {
                const txt = await response.text().catch(() => '');
                serverError = `Server returned ${response.status}: ${txt.slice(0, 300)}`;
                console.error('RepData failed:', response.status, txt);
                online = false;
            }
        } catch (err) {
            console.error('RepData fetch failed:', err);
            serverError = err.message || 'Network error';
            online = false;
        }
    }

    const inRange = (d) => (!fromDate || d >= fromDate) && (!toDate || d <= toDate);

    const localSales = savedTx
        .filter(t => t.type === 'Sale' && inRange(t.date))
        .map(s => ({ date: s.date, invoiceNo: s.invoiceNo, client: s.client, total: s.total, paid: 0, returns: 0, isLocal: true }));
    const localPayments = savedTx
        .filter(t => t.type === 'Payment' && inRange(t.date))
        .map(p => ({ date: p.date, client: p.client, amount: p.total, isLocal: true }));
    const localReturns = savedTx
        .filter(t => t.type === 'Return' && inRange(t.date))
        .map(r => ({ date: r.date, client: r.client, amount: r.total, isLocal: true }));

    rawServerSales    = [...(data.sales    || []), ...localSales];
    rawServerBalances = data.balances || [];
    rawServerPayments = [...(data.payments || []), ...localPayments];
    rawServerReturns  = [...(data.returns  || []), ...localReturns];
    rawServerOpening  = data.openingBalances || {};

    if (rawServerSales.length === 0 && rawServerBalances.length === 0 &&
        rawServerPayments.length === 0 && rawServerReturns.length === 0) {
        if (serverError) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${t('js.rep.error')}${serverError}</td></tr>`;
        } else {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">${t('js.rep.noData')}${online ? t('js.rep.serverOrLocal') : t('js.rep.localOnly')}${t('js.rep.forPeriod')}</td></tr>`;
        }
        return;
    }

    renderReportTable();
}

function renderReportTable() {
    const tbody = document.getElementById('reportLines');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (currentReportMode === 'sales') {
        let totalSales = 0;
        rawServerSales.forEach(s => {
            const balColor = (s.total - s.paid) > 0.01 ? 'text-danger fw-bold' : 'text-success';
            totalSales += (s.total || 0);
            const icon = s.isLocal ? '📱' : '☁️';

            tbody.innerHTML += `<tr>
                <td>${s.date}</td>
                <td><strong>${icon} ${s.invoiceNo}</strong></td>
                <td>${s.client}</td>
                <td class="text-end text-dark">${(s.total || 0).toFixed(2)}</td>
                <td class="text-end text-success">${(s.paid || 0).toFixed(2)}</td>
                <td class="text-end text-warning text-dark">${(s.returns || 0).toFixed(2)}</td>
                <td class="text-end ${balColor}">${((s.total || 0) - (s.paid || 0)).toFixed(2)}</td>
            </tr>`;
        });
        document.getElementById('repTotalSales').innerText = totalSales.toFixed(2);
    } else {
        const grouped = {};
        function ensureClient(c) {
            const key = c || 'Unknown';
            if (!grouped[key]) {
                grouped[key] = {
                    invoices: 0,
                    total: 0,
                    paid: 0,
                    returns: 0,
                    opening: rawServerOpening[key.trim().toLowerCase()] || 0,
                    balance: 0
                };
            }
            return key;
        }

        rawServerSales.forEach(s => {
            const c = ensureClient(s.client);
            grouped[c].invoices += 1;
            grouped[c].total += (s.total || 0);
        });

        rawServerPayments.forEach(p => {
            const c = ensureClient(p.client);
            grouped[c].paid += p.amount;
        });

        rawServerReturns.forEach(r => {
            const c = ensureClient(r.client);
            grouped[c].returns += r.amount;
        });

        let totalSales = 0, totalBalance = 0;

        Object.keys(grouped).forEach(c => {
            grouped[c].balance = grouped[c].opening + grouped[c].total - grouped[c].paid - grouped[c].returns;
            totalSales   += grouped[c].total;
            totalBalance += grouped[c].balance;
        });

        document.getElementById('repTotalSales').innerText   = totalSales.toFixed(2);
        document.getElementById('repTotalBalance').innerText = totalBalance.toFixed(2);
        document.getElementById('reportSummary').style.display = 'flex';

        const sortedClients = Object.keys(grouped).sort((a, b) => grouped[b].balance - grouped[a].balance);

        sortedClients.forEach(client => {
            const g = grouped[client];
            const balColor = g.balance > 0.01 ? 'text-danger fw-bold' : 'text-success';

            tbody.innerHTML += `<tr>
                <td><strong>☁️ ${client}</strong></td>
                <td class="text-center">${g.invoices}</td>
                <td class="text-end text-dark">${g.total.toFixed(2)}</td>
                <td class="text-end text-success">${g.paid.toFixed(2)}</td>
                <td class="text-end text-warning text-dark">${g.returns.toFixed(2)}</td>
                <td class="text-end ${balColor}">${g.balance.toFixed(2)}</td>
            </tr>`;
        });
    }
}

// ============================================================
// SHARED & EXPORT
// ============================================================
function saveAndRender() {
    localStorage.setItem('salute_saved_v2', JSON.stringify(savedTx));
    renderSavedTable();
}

function renderSavedTable() {
    const tbody = document.getElementById('savedLines');
    if (!tbody) return;
    tbody.innerHTML = '';
    savedTx.forEach((t, i) => {
        const cls = t.type === 'Sale' ? 'bg-success' : (t.type === 'Return' ? 'bg-warning text-dark' : 'bg-info');
        tbody.innerHTML += `<tr>
            <td><span class="badge ${cls}">${t.type}</span></td>
            <td>${t.invoiceNo}</td><td>${t.client}</td><td>${t.total.toFixed(2)}</td>
            <td><button class="btn btn-sm text-danger p-0" onclick="removeTx(${i})" title="Delete">✖</button></td>
        </tr>`;
    });
    document.getElementById('savedCount').innerText = savedTx.length + t('saved.badge');
}

function removeTx(i) {
    if (confirm(t('js.saved.deleted'))) {
        savedTx.splice(i, 1);
        saveAndRender();
    }
}

function clearAll() {
    if (confirm(t('js.saved.clearAll'))) {
        savedTx = [];
        saveAndRender();
    }
}

function exportExcel() {
    if (savedTx.length === 0) return alert(t('js.noDataExport'));
    let excelData = [];

    savedTx.forEach(t => {
        const isSale = t.type === 'Sale';
        const isRet  = t.type === 'Return';
        const isPay  = t.type === 'Payment';
        const month  = new Date(t.date).getMonth();
        const quarter = "Q" + Math.ceil((month + 1) / 3);
        const monthName = new Date(t.date).toLocaleString(currentLang === 'ar' ? 'ar-EG' : 'default', { month: 'long' });

        if (isPay) {
            excelData.push({
                "qurter": quarter,
                "code": t.invoiceNo,
                "movement": 0,
                "Date": t.date,
                "Transaction": "Payments",
                "product": "Payment on Account",
                "quantity": 0,
                "Price": 0,
                "Discount": "0.00%",
                "netPrice": 0,
                "Arabic_name": t.clientAr,
                "InvoiceNo": t.invoiceNo,
                "Client": t.client,
                "discription": `Payment against Invoice ${t.invoiceNo}`,
                "super visor": currentRep.supervisor || "",
                "sales rep": currentRep.name,
                "cost": 0,
                "doc#": t.invoiceNo,
                "PaymentMethod": t.payType || "Cash",
                "returns": 0,
                "Paid": t.total,
                "requested_amount": 0,
                "totalof return": 0,
                "returns_price": 0,
                "returns_value": 0,
                "price_code": "MISC",
                "Sales": 0,
                "Governorate": t.governorate,
                "Region": t.region,
                "sales_net": 0,
                "Cost_net": 0,
                "Month": monthName,
                "AgingLimit": 90
            });
        } else {
            t.lines.forEach(line => {
                const prodName = line.productName || line.product || 'Unknown';
                const prodCode = line.productCode || '';
                const invRef   = t.invoiceNo;

                const finalCode      = prodCode ? prodCode : invRef;
                const finalPriceCode = isRet ? invRef : (prodName + invRef);

                const unitNetPrice  = line.qty > 0 ? (line.netPrice / line.qty) : line.price;
                const lineTotalCost = line.cost * line.qty;

                excelData.push({
                    "qurter": quarter, "code": finalCode, "movement": isSale ? -line.qty : line.qty,
                    "Date": t.date, "Transaction": isSale ? "Sales" : "Returns", "product": prodName,
                    "quantity": isSale ? line.qty : 0, "Price": line.price,
                    "Discount": isSale ? (line.disc + "%") : "0.00%",
                    "netPrice": isSale ? unitNetPrice : line.price, "Arabic_name": t.clientAr,
                    "InvoiceNo": t.invoiceNo, "Client": t.client,
                    "discription": isSale ? "Mobile App Sale" : "Return against " + t.originalInvoiceNo,
                    "super visor": currentRep.supervisor || "", "sales rep": currentRep.name, "cost": line.cost,
                    "doc#": t.invoiceNo, "PaymentMethod": isSale ? t.payType : "Credit", "returns": isRet ? line.qty : 0,
                    "Paid": 0,
                    "requested_amount": isSale ? (line.price * line.qty) : 0,
                    "totalof return": isRet ? line.total : 0, "returns_price": isRet ? line.price : 0,
                    "returns_value": isRet ? line.total : 0, "price_code": finalPriceCode,
                    "Sales": isSale ? line.netPrice : 0, "Governorate": t.governorate, "Region": t.region,
                    "sales_net": isSale ? line.netPrice : -line.total, "Cost_net": isSale ? lineTotalCost : -lineTotalCost,
                    "Month": monthName, "AgingLimit": 90
                });
            });
        }
    });

    const ws = XLSX.utils.json_to_sheet(excelData);
    ws['!cols'] = []; ws['!cols'][16] = { hidden: true }; ws['!cols'][30] = { hidden: true };
    ws['!protect'] = { password: "SaluteAdmin2026", formatColumns: false, formatCells: false, selectLockedCells: false };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, `FieldData_${currentRep.name}_${new Date().getTime()}.xlsx`);
}
