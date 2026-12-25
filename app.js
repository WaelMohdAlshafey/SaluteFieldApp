window.APP_VERSION = 'v34';
console.log('Salute app.js v34 loaded');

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

let selectedReportClient = ''; // English client name or ''

let lastSyncTime = 0;
let syncIntervalMs = 15 * 60 * 1000;
let syncIntervalTimer = null;

const API_ROOT = 'https://saluteonline.runasp.net/api';
const API_BASE = `${API_ROOT}/MobileData`;
const AUTH_BASE = `${API_ROOT}/MobileAuth`;
const VALID_SYNC_INTERVALS = [0, 900000, 1800000, 3600000];
const DEFAULT_SYNC_INTERVAL_MS = 900000;
const CLIENT_SELECT_IDS = ['saleClient', 'retClient', 'payClient', 'stmtClient'];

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
        'sale.invoiceNo': 'Invoice #', 'common.date': 'Date', 'common.client': 'Client', 'common.clientAr': 'AR', 'common.store': 'Store',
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
        'saved.badge': ' Saved',
        'client.typePlaceholder': 'Type client name...',
        'client.allPlaceholder': 'All clients — type to filter...',
        'client.noMatch': 'No matching clients'
    },
    ar: {
        'app.title': 'سالوت أون لاين',
        'sync.manual': 'يدوي', 'sync.15m': '15 دقيقة', 'sync.30m': '30 دقيقة', 'sync.1h': 'ساعة',
        'conn.offline': 'غير متصل', 'conn.online': 'متصل',
        'login.title': 'تسجيل الدخول', 'login.email': 'البريد الإلكتروني', 'login.password': 'كلمة المرور', 'login.signIn': 'دخول', 'login.signingIn': 'جاري الدخول...',
        'nav.logout': 'خروج',
        'tab.sales': 'المبيعات', 'tab.returns': 'المرتجعات', 'tab.payments': 'المدفوعات', 'tab.statement': 'كشف الحساب', 'tab.reports': 'التقارير',
        'discount.label': 'الخصم:',
        'disc.methodSequential': 'متسلسل (تراكمي)', 'disc.methodAdditive': 'جمعي',
        'method.prefix': 'الطريقة: ',
        'sale.invoiceNo': 'رقم الفاتورة', 'common.date': 'التاريخ', 'common.client': 'العميل', 'common.clientAr': 'عربي', 'common.store': 'المخزن',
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
        'saved.badge': ' محفوظ',
        'client.typePlaceholder': 'اكتب اسم العميل...',
        'client.allPlaceholder': 'كل العملاء — اكتب للتصفية...',
        'client.noMatch': 'لا يوجد عملاء مطابقون'
    }
};

function tr(key) {
    const dict = I18N[currentLang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
}

function escapeHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function normKey(s) {
    return String(s == null ? '' : s).trim().toLowerCase();
}

// ============================================================
// CLIENT SEARCHABLE DROPDOWN HELPERS
// ============================================================
function showClientArabicEnabled() {
    return localStorage.getItem('salute_client_ar') !== '0';
}

function getClientDisplayName(c) {
    if (!c) return '';
    const ar = (c.arabicName || '').trim();
    const en = (c.name || '').trim();
    if (showClientArabicEnabled() && ar) return ar;
    return en;
}

function getClientArabicByEnglishName(englishName) {
    const key = normKey(englishName);
    if (!key) return '';
    const c = allClients.find(x => normKey(x.name) === key);
    return c && c.arabicName ? c.arabicName.trim() : '';
}

function getClientDisplayByEnglishName(englishName, arFallback) {
    const ar = getClientArabicByEnglishName(englishName) || (arFallback || '').trim();
    if (showClientArabicEnabled() && ar) return ar;
    return englishName || '';
}

function syncSearchableInputs() {
    const placeholder = tr('client.typePlaceholder');
    CLIENT_SELECT_IDS.forEach(selectId => {
        const sel = document.getElementById(selectId);
        const searchInput = document.getElementById(selectId + 'Search');
        if (!sel || !searchInput) return;

        searchInput.placeholder = placeholder;
        const val = sel.value;
        if (!val) {
            searchInput.value = '';
            return;
        }
        const opt = sel.options[sel.selectedIndex];
        const ar = opt ? (opt.getAttribute('data-ar') || '') : '';
        searchInput.value = getClientDisplayByEnglishName(val, ar);
    });

    const repSearch = document.getElementById('repClientFilterSearch');
    if (repSearch) {
        repSearch.placeholder = tr('client.allPlaceholder');
        if (selectedReportClient) {
            repSearch.value = getClientDisplayByEnglishName(selectedReportClient, '');
        } else if (document.activeElement !== repSearch) {
            repSearch.value = '';
        }
    }
}

function buildFilteredClientList(query) {
    const q = normKey(query);
    if (!q) return allClients.slice();

    return allClients.filter(c => {
        const en = normKey(c.name);
        const ar = normKey(c.arabicName);
        const code = normKey(c.code);
        return en.includes(q) || (ar && ar.includes(q)) || (code && code.includes(q));
    });
}

function openClientDropdown(selectId) {
    const listEl = document.getElementById(selectId + 'List');
    const inputEl = document.getElementById(selectId + 'Search');
    if (!listEl || !inputEl) return;

    // close others
    CLIENT_SELECT_IDS.forEach(id => {
        if (id !== selectId) closeClientDropdown(id);
    });
    closeReportClientDropdown();

    // show full list on focus unless already typing
    renderClientDropdownItems(selectId, buildFilteredClientList(inputEl.value === getCurrentSelectedDisplay(selectId) ? '' : inputEl.value));
    listEl.classList.add('show');
}

function getCurrentSelectedDisplay(selectId) {
    const sel = document.getElementById(selectId);
    if (!sel || !sel.value) return '';
    const opt = sel.options[sel.selectedIndex];
    return getClientDisplayByEnglishName(sel.value, opt ? opt.getAttribute('data-ar') : '');
}

function closeClientDropdown(selectId) {
    const listEl = document.getElementById(selectId + 'List');
    if (listEl) listEl.classList.remove('show');
}

function filterClientDropdown(selectId, query) {
    const listEl = document.getElementById(selectId + 'List');
    if (!listEl) return;
    const list = buildFilteredClientList(query);
    renderClientDropdownItems(selectId, list);
    listEl.classList.add('show');
}

function renderClientDropdownItems(selectId, list) {
    const listEl = document.getElementById(selectId + 'List');
    if (!listEl) return;

    if (!list || list.length === 0) {
        listEl.innerHTML = `<div class="client-dropdown-empty">${tr('client.noMatch')}</div>`;
        return;
    }

    const showAr = showClientArabicEnabled();
    listEl.innerHTML = list.map(c => {
        const main = showAr && c.arabicName ? c.arabicName : c.name;
        const sub = showAr && c.arabicName ? c.name : '';
        return `<div class="client-dropdown-item" onmousedown="selectClientFromDropdown('${selectId}', '${escapeHtml(c.name).replace(/'/g, "\\'")}')">
            <span>${escapeHtml(main)}</span>
            ${sub ? `<span class="sub-name">${escapeHtml(sub)}</span>` : ''}
        </div>`;
    }).join('');
}

function selectClientFromDropdown(selectId, englishName) {
    const sel = document.getElementById(selectId);
    const input = document.getElementById(selectId + 'Search');
    if (!sel || !input) return;

    for (let i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === englishName) {
            sel.selectedIndex = i;
            break;
        }
    }

    const opt = sel.options[sel.selectedIndex];
    input.value = getClientDisplayByEnglishName(englishName, opt ? opt.getAttribute('data-ar') : '');
    closeClientDropdown(selectId);

    // Trigger existing onchange logic
    if (typeof sel.onchange === 'function') {
        sel.onchange();
    } else {
        sel.dispatchEvent(new Event('change'));
    }
}

function clearClientSelection(selectId) {
    const sel = document.getElementById(selectId);
    const input = document.getElementById(selectId + 'Search');
    if (sel) {
        sel.value = '';
        if (typeof sel.onchange === 'function') sel.onchange();
    }
    if (input) input.value = '';
    closeClientDropdown(selectId);
}

// Reports client filter dropdown
function openReportClientDropdown() {
    CLIENT_SELECT_IDS.forEach(id => closeClientDropdown(id));
    const input = document.getElementById('repClientFilterSearch');
    const listEl = document.getElementById('repClientFilterList');
    if (!input || !listEl) return;
    const q = input.value === getClientDisplayByEnglishName(selectedReportClient, '') ? '' : input.value;
    renderReportClientItems(buildFilteredClientList(q));
    listEl.classList.add('show');
}

function closeReportClientDropdown() {
    const listEl = document.getElementById('repClientFilterList');
    if (listEl) listEl.classList.remove('show');
}

function filterReportClientDropdown(query) {
    const listEl = document.getElementById('repClientFilterList');
    if (!listEl) return;
    renderReportClientItems(buildFilteredClientList(query));
    listEl.classList.add('show');
}

function renderReportClientItems(list) {
    const listEl = document.getElementById('repClientFilterList');
    if (!listEl) return;
    if (!list || list.length === 0) {
        listEl.innerHTML = `<div class="client-dropdown-empty">${tr('client.noMatch')}</div>`;
        return;
    }
    const showAr = showClientArabicEnabled();
    listEl.innerHTML = list.map(c => {
        const main = showAr && c.arabicName ? c.arabicName : c.name;
        const sub = showAr && c.arabicName ? c.name : '';
        return `<div class="client-dropdown-item" onmousedown="selectReportClient('${escapeHtml(c.name).replace(/'/g, "\\'")}')">
            <span>${escapeHtml(main)}</span>
            ${sub ? `<span class="sub-name">${escapeHtml(sub)}</span>` : ''}
        </div>`;
    }).join('');
}

function selectReportClient(englishName) {
    selectedReportClient = englishName;
    const input = document.getElementById('repClientFilterSearch');
    if (input) input.value = getClientDisplayByEnglishName(englishName, '');
    closeReportClientDropdown();
    loadMyReports();
}

function clearReportClientFilter() {
    selectedReportClient = '';
    const input = document.getElementById('repClientFilterSearch');
    if (input) input.value = '';
    closeReportClientDropdown();
    loadMyReports();
}

function matchesReportClientFilter(clientValue) {
    if (!selectedReportClient) return true;
    const norm = normKey(clientValue);
    const selEn = normKey(selectedReportClient);
    const selAr = normKey(getClientArabicByEnglishName(selectedReportClient));
    if (norm === selEn) return true;
    if (selAr && norm === selAr) return true;
    return false;
}

// ============================================================
// LANGUAGE & UI HELPERS
// ============================================================
function updateConnectionStatus() {
    const connEl = document.getElementById('connectionStatus');
    if (!connEl) return;
    if (navigator.onLine) {
        connEl.className = 'badge bg-success';
        connEl.innerText = tr('conn.online');
    } else {
        connEl.className = 'badge bg-warning text-dark';
        connEl.innerText = tr('conn.offline');
    }
}

function toggleLanguage() {
    currentLang = currentLang === 'en' ? 'ar' : 'en';
    localStorage.setItem('salute_lang', currentLang);
    applyLanguage();
}

function toggleClientArabic(checked) {
    localStorage.setItem('salute_client_ar', checked ? '1' : '0');
    document.querySelectorAll('.client-ar-check').forEach(cb => cb.checked = checked);
    refreshClientDropdowns();
    syncSearchableInputs();
    renderReportTable();
}

function applyLanguage() {
    const isAr = currentLang === 'ar';
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = tr('app.title');

    const btn = document.getElementById('langToggleBtn');
    if (btn) btn.textContent = isAr ? 'English' : 'العربية';

    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (key === 'conn.offline') return;
        el.textContent = tr(key);
    });

    const showClientAr = showClientArabicEnabled();
    document.querySelectorAll('.client-ar-check').forEach(cb => cb.checked = showClientAr);

    updateConnectionStatus();
    updateDiscountUI();
    updatePostModeUI();
    updateSyncBadge();
    renderCurrentSale();
    renderCurrentRet();
    renderSavedTable();
    switchReportMode(currentReportMode);

    loadData({
        clients: allClients,
        products: allProducts,
        stores: allStores,
        priceHistory: priceHistory,
        discountMethod: discountMethod
    });
    refreshClientDropdowns();
    syncSearchableInputs();

    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn && !currentRep) loginBtn.textContent = tr('login.signIn');

    const stmtDetails = document.getElementById('stmtDetails');
    if (stmtDetails && stmtDetails.style.display !== 'none') {
        renderInvoiceStatement();
    }
}

window.toggleLanguage = toggleLanguage;
window.applyLanguage = applyLanguage;
window.toggleClientArabic = toggleClientArabic;
window.openClientDropdown = openClientDropdown;
window.filterClientDropdown = filterClientDropdown;
window.selectClientFromDropdown = selectClientFromDropdown;
window.clearClientSelection = clearClientSelection;
window.closeClientDropdown = closeClientDropdown;
window.openReportClientDropdown = openReportClientDropdown;
window.filterReportClientDropdown = filterReportClientDropdown;
window.selectReportClient = selectReportClient;
window.clearReportClientFilter = clearReportClientFilter;
window.closeReportClientDropdown = closeReportClientDropdown;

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
            badge.innerText = tr('post.on');
        }
        if (saleBtn) saleBtn.innerText = tr('btn.postSale');
        if (retBtn) retBtn.innerText = tr('btn.postRet');
        if (payBtn) payBtn.innerText = tr('btn.postPay');
    } else {
        if (badge) {
            badge.className = 'badge bg-secondary';
            badge.innerText = tr('post.off');
        }
        if (saleBtn) saleBtn.innerText = tr('btn.localSale');
        if (retBtn) retBtn.innerText = tr('btn.localRet');
        if (payBtn) payBtn.innerText = tr('btn.localPay');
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
        statusEl.innerHTML = tr('js.sync.loginReq');
        statusEl.className = 'badge bg-warning text-dark';
        return;
    }

    statusEl.innerHTML = tr('js.sync.syncing');
    statusEl.className = 'badge bg-info';

    try {
        const resp = await fetch(API_BASE, { cache: 'no-store', headers: authHeaders() });

        if (resp.status === 401 || resp.status === 403) {
            clearAuth();
            statusEl.innerHTML = tr('js.sync.loginReq');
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
        syncSearchableInputs();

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

        statusEl.innerHTML = tr('js.sync.ok') + relativeTime(lastSyncTime);
        statusEl.className = 'badge bg-success';
        connEl.className   = 'badge bg-success';
        connEl.innerText   = tr('conn.online');
    } catch (err) {
        console.warn('Sync error:', err);
        statusEl.innerHTML = tr('js.sync.failed');
        statusEl.className = 'badge bg-warning text-dark';
        connEl.className   = 'badge bg-warning text-dark';
        connEl.innerText   = tr('conn.offline');
    }
}

function relativeTime(ts) {
    if (!ts) return tr('js.sync.timeout');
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
        el.innerHTML = tr('js.sync.never');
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
    updateConnectionStatus();
    if (currentRep) syncNow();
});
window.addEventListener('offline', () => {
    updateConnectionStatus();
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
        errEl.textContent = tr('js.err.emailPass');
        errEl.style.display = 'block';
        return;
    }

    btn.disabled = true;
    btn.textContent = tr('login.signingIn');

    try {
        const resp = await fetch(`${AUTH_BASE}/Login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!resp.ok) {
            const body = await resp.json().catch(() => ({}));
            errEl.textContent = body.error || tr('js.err.invalid');
            errEl.style.display = 'block';
            return;
        }

        const data = await resp.json();

        if (!data.token) {
            errEl.textContent = tr('js.err.noToken');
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
        errEl.textContent = tr('js.err.network');
        errEl.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.textContent = tr('login.signIn');
    }
}

async function logoutRep() {
    if (!confirm(tr('js.logoutConfirm'))) return;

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
    syncSearchableInputs();
}

// ============================================================
// DATA
// ============================================================
function updateDiscountUI() {
    const methodStr = discountMethod || "Sequential";

    const topBadge = document.getElementById('topDiscountBadge');
    if (topBadge) {
        const label = methodStr === "Additive" ? tr('disc.methodAdditive') : tr('disc.methodSequential');
        topBadge.innerText = tr('method.prefix') + label;
        topBadge.className = methodStr === "Additive"
            ? "badge bg-warning text-dark"
            : "badge bg-info text-dark";
    }

    const bannerSpan = document.getElementById('bannerDiscountMethod');
    const bannerDiv  = document.getElementById('divDiscountMethod');
    if (bannerSpan) {
        if (methodStr === "Additive") {
            bannerSpan.innerText = tr('disc.methodAdditive');
            if (bannerDiv) bannerDiv.className = "alert alert-warning py-2 mb-2 text-center text-dark fw-bold";
        } else {
            bannerSpan.innerText = tr('disc.methodSequential');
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

    const saleProdSel = document.getElementById('saleProduct');
    const saleProdVal = saleProdSel ? saleProdSel.value : '';

    const prodHtml = `<option value="">${tr('common.selectProduct')}</option>` + allProducts.map(p =>
        `<option value="${escapeHtml(p.name)}" data-id="${p.id || 0}" data-code="${escapeHtml(p.code || '')}" data-price="${p.price}" data-cost="${p.cost}">${escapeHtml(p.name)}</option>`
    ).join('');
    ['saleProduct', 'retProduct'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.innerHTML = prodHtml;
            if (id === 'saleProduct' && saleProdVal) el.value = saleProdVal;
        }
    });
}

function refreshClientDropdowns() {
    const ids = CLIENT_SELECT_IDS;
    const savedVals = {};
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) savedVals[id] = el.value;
    });

    const clientHtml = `<option value="">${tr('common.selectClient')}</option>` + allClients.map(c => {
        return `<option value="${escapeHtml(c.name)}" data-id="${c.id || ''}" data-code="${escapeHtml(c.code || '')}" data-ar="${escapeHtml(c.arabicName || '')}" data-area="${escapeHtml(c.areaName || '')}" data-city="${escapeHtml(c.cityName || '')}">${escapeHtml(getClientDisplayName(c))}</option>`;
    }).join('');

    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.innerHTML = clientHtml;
            if (savedVals[id]) el.value = savedVals[id];
        }
    });

    syncSearchableInputs();
}

function getStoreAreaCity(storeId) {
    if (!storeId) return { area: '', city: '' };
    const store = allStores.find(s => String(s.id) === String(storeId));
    return store ? { area: store.area || '', city: store.city || '' } : { area: '', city: '' };
}

function autoSelectStore() {
    const clientSel = document.getElementById('saleClient');
    const cOpt = clientSel.options[clientSel.selectedIndex];
    const areaName = (cOpt ? (cOpt.getAttribute('data-area') || '') : '').trim().toLowerCase();
    const cityName = (cOpt ? (cOpt.getAttribute('data-city') || '') : '').trim().toLowerCase();
    const storeSel = document.getElementById('saleStore');

    if (!clientSel.value) {
        storeSel.innerHTML = `<option value="">${tr('common.selectClientFirst')}</option>`;
        return;
    }

    let matchedStores = allStores.filter(s => s.type === 'SUB'    && (s.city || '').trim().toLowerCase() === cityName && cityName !== '');
    if (matchedStores.length === 0) matchedStores = allStores.filter(s => s.type === 'PARENT' && (s.area || '').trim().toLowerCase() === areaName && areaName !== '');
    if (matchedStores.length === 0) matchedStores = allStores.filter(s => s.type === 'MAIN');
    if (matchedStores.length === 0) matchedStores = allStores;

    if (matchedStores.length > 0) {
        storeSel.innerHTML = matchedStores.map(store =>
            `<option value="${store.id}" data-area="${escapeHtml(store.area || '')}" data-city="${escapeHtml(store.city || '')}">${escapeHtml(store.name)}</option>`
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
    if (!prodSel.value) return alert(tr('js.sale.selectProduct'));

    const pOpt = prodSel.options[prodSel.selectedIndex];
    const qty  = parseFloat(document.getElementById('saleQty').value) || 0;
    const price = parseFloat(document.getElementById('salePrice').value) || 0;
    const reg  = parseFloat(document.getElementById('saleReg').value) || 0;
    const cash = parseFloat(document.getElementById('saleCash').value) || 0;
    const add  = parseFloat(document.getElementById('saleAdd').value) || 0;

    if (qty <= 0) return alert(tr('js.sale.qtyGtZero'));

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
            <td style="max-width: 80px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(l.product)}</td>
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
    if (confirm(tr('js.sale.clearConfirm'))) {
        currentSale = { lines: [], gross: 0, discount: 0, total: 0 };
        renderCurrentSale();
        document.getElementById('saleInvoice').value = '';
        document.getElementById('saleClient').value = '';
        document.getElementById('salePaid').value = 0;
        syncSearchableInputs();
    }
}

async function saveSaleInvoice() {
    const inv = document.getElementById('saleInvoice').value.trim();
    const clientSel = document.getElementById('saleClient');
    const storeSel  = document.getElementById('saleStore');
    if (!inv || !clientSel.value || !storeSel.value || currentSale.lines.length === 0)
        return alert(tr('js.sale.fillHeader'));

    const cOpt = clientSel.options[clientSel.selectedIndex];
    const clientId = parseInt(cOpt ? cOpt.getAttribute('data-id') : 0) || 0;
    const storeAreaCity = getStoreAreaCity(storeSel.value);
    const paidVal = parseFloat(document.getElementById('salePaid').value) || 0;
    const payType = document.getElementById('salePayType').value;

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
                alert(tr('js.postFailed') + (data.error || resp.status));
                return;
            }

            currentSale = { lines: [], gross: 0, discount: 0, total: 0 };
            renderCurrentSale();
            document.getElementById('saleInvoice').value = '';
            document.getElementById('saleClient').value = '';
            document.getElementById('salePaid').value = 0;
            syncSearchableInputs();

            alert(data.alreadyPosted
                ? tr('js.alreadyPosted') + data.invoiceNumber + ")."
                : tr('js.invoicePosted') + data.invoiceNumber);

            await syncNow();
            return;
        } catch (e) {
            alert(tr('js.netErrorLocal'));
        }
    }

    savedTx.push({
        type: 'Sale', invoiceNo: inv, date: document.getElementById('saleDate').value,
        client: clientSel.value, clientCode: cOpt ? cOpt.getAttribute('data-code') : '', clientAr: cOpt ? cOpt.getAttribute('data-ar') : '',
        governorate: cOpt ? cOpt.getAttribute('data-area') : '', region: cOpt ? cOpt.getAttribute('data-city') : '',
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
            client: clientSel.value, clientCode: cOpt ? cOpt.getAttribute('data-code') : '', clientAr: cOpt ? cOpt.getAttribute('data-ar') : '',
            governorate: cOpt ? cOpt.getAttribute('data-area') : '', region: cOpt ? cOpt.getAttribute('data-city') : '',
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
    syncSearchableInputs();

    saveAndRender();
}

// ============================================================
// RETURNS
// ============================================================
async function loadClientInvoices() {
    const clientSel = document.getElementById('retClient');
    const clientName = clientSel.value;
    const invSelect = document.getElementById('retInvoiceSelect');
    invSelect.innerHTML = `<option value="">${tr('common.loading')}</option>`;

    if (!clientName) {
        document.getElementById('retInvoiceLines').innerHTML = `<p class="text-muted small mb-0">${tr('common.selectClientFirstMsg')}</p>`;
        return;
    }

    const clientId = clientSel.options[clientSel.selectedIndex] ? clientSel.options[clientSel.selectedIndex].getAttribute('data-id') : '';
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

    const localSales = savedTx.filter(item => item.type === 'Sale' && normKey(item.client) === normKey(clientName));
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
        invSelect.innerHTML = `<option value="">${tr('common.noInvoices')}</option>`;
        document.getElementById('retInvoiceLines').innerHTML = `<p class="text-danger small mb-0">${tr('common.noInvoicesFound')}</p>`;
        return;
    }

    invSelect.innerHTML = `<option value="">${tr('common.selectInvoice')}</option>`;
    allInvoices.forEach((inv, idx) => {
        invSelect.innerHTML += `<option value="${idx}">${inv.invoiceNumber} · ${inv.date} · ${inv.total.toFixed(2)}</option>`;
    });

    document.getElementById('retInvoiceLines').innerHTML = `<p class="text-muted small mb-0">${tr('ret.selectClientAndInv')}</p>`;
    currentRet = { lines: [], total: 0 };
    renderCurrentRet();
}

function loadInvoiceLines() {
    const invIdx = document.getElementById('retInvoiceSelect').value;
    if (invIdx === '') return;

    const inv = allInvoices[parseInt(invIdx)];
    if (!inv) return;

    let html = `<table class="table table-sm mb-0"><thead><tr><th style="width:28px"></th><th>${tr('common.product')}</th><th class="text-center">${tr('js.ret.sold')}</th><th class="text-center">${tr('js.ret.ret')}</th><th class="text-end">${tr('common.netPrice')}</th></tr></thead><tbody>`;
    inv.lines.forEach((line, i) => {
        const actualNetPrice = line.netPrice !== undefined && line.netPrice > 0 ? line.netPrice : line.price;

        html += `<tr>
            <td><input type="checkbox" class="form-check-input ret-line-check" data-idx="${i}" onchange="updateRetLineTotal()"></td>
            <td style="font-size:11px">${escapeHtml(line.productName)}</td>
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
            <td style="max-width: 80px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(l.productName)}</td>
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
    if (!silent && !confirm(tr('js.ret.clearConfirm'))) return;
    currentRet = { lines: [], total: 0 };
    renderCurrentRet();
    document.getElementById('retReturnNo').value = '';
    document.getElementById('retInvoiceSelect').value = '';
    document.getElementById('retInvoiceLines').innerHTML = `<p class="text-muted small mb-0">${tr('ret.selectClientAndInv')}</p>`;
}

async function saveReturn() {
    const returnNo = document.getElementById('retReturnNo').value.trim();
    const clientSel = document.getElementById('retClient');
    const clientName = clientSel.value;
    const invIdx = document.getElementById('retInvoiceLines').dataset.invIdx;

    if (!returnNo || !clientName || !invIdx || currentRet.lines.length === 0) {
        return alert(tr('js.ret.fill'));
    }

    const originalInv = allInvoices[parseInt(invIdx)];
    const cOpt = clientSel.options[clientSel.selectedIndex];
    const clientId = parseInt(cOpt ? cOpt.getAttribute('data-id') : 0) || 0;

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
                alert(tr('js.postFailed') + (data.error || resp.status));
                return;
            }
            clearCurrentRet(true);
            alert(tr('js.ret.posted') + (data.returnNumber || returnNo));
            await syncNow();
            return;
        } catch (e) {
            alert(tr('js.netErrorLocal'));
        }
    }

    savedTx.push({
        type: 'Return', invoiceNo: returnNo, originalInvoiceNo: originalInv.invoiceNumber,
        date: document.getElementById('retDate').value, client: clientName,
        clientCode: cOpt ? cOpt.getAttribute('data-code') : '', clientAr: cOpt ? cOpt.getAttribute('data-ar') : '',
        governorate: cOpt ? cOpt.getAttribute('data-area') : '', region: cOpt ? cOpt.getAttribute('data-city') : '',
        total: currentRet.total, lines: currentRet.lines.map(l => ({ ...l }))
    });

    clearCurrentRet(true);
    saveAndRender();
    alert(tr('js.ret.savedLocal'));
}

// ============================================================
// PAYMENTS
// ============================================================
async function loadPaymentInvoices() {
    const clientSel = document.getElementById('payClient');
    const clientName = clientSel.value;
    const invSelect = document.getElementById('payInvoiceSelect');

    invSelect.innerHTML = `<option value="">${tr('common.loading')}</option>`;
    document.getElementById('payAmount').value = 0;

    if (!clientName) {
        invSelect.innerHTML = `<option value="">${tr('common.selectClientFirst')}</option>`;
        return;
    }

    const clientId = clientSel.options[clientSel.selectedIndex] ? clientSel.options[clientSel.selectedIndex].getAttribute('data-id') : '';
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

    const localSales = savedTx.filter(item => item.type === 'Sale' && normKey(item.client) === normKey(clientName));
    localSales.forEach(ls => {
        if (!allClientInvoices.find(si => si.invoiceNumber === ls.invoiceNo)) {
            allClientInvoices.push({
                id: 'local_' + ls.invoiceNo, invoiceNumber: ls.invoiceNo, date: ls.date, total: ls.total, isLocal: true
            });
        }
    });

    if (allClientInvoices.length === 0) {
        invSelect.innerHTML = `<option value="">${tr('common.noInvoices')}</option>`;
        return;
    }

    invSelect.innerHTML = `<option value="">${tr('common.selectInvoice')}</option>`;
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
    savedTx.filter(item => item.type === 'Return' && item.originalInvoiceNo === invNo).forEach(r => {
        totalReturns += r.total;
    });

    let totalPaid = 0;
    savedTx.filter(item => item.type === 'Payment' && item.originalInvoiceNo === invNo).forEach(p => {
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
        return alert(tr('js.pay.selectInv'));
    }

    const cOpt = clientSel.options[clientSel.selectedIndex];
    const clientId = parseInt(cOpt ? cOpt.getAttribute('data-id') : 0) || 0;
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
                alert(tr('js.postFailed') + (data.error || resp.status));
                return;
            }
            clearPaymentForm();
            alert(tr('js.pay.posted'));
            await syncNow();
            return;
        } catch (e) {
            alert(tr('js.netErrorLocal'));
        }
    }

    savedTx.push({
        type: 'Payment',
        invoiceNo: receipt,
        originalInvoiceNo: inv,
        invoiceTotal: invTotal,
        date: document.getElementById('payDate').value,
        client: clientSel.value, clientCode: cOpt ? cOpt.getAttribute('data-code') : '', clientAr: cOpt ? cOpt.getAttribute('data-ar') : '',
        governorate: cOpt ? cOpt.getAttribute('data-area') : '', region: cOpt ? cOpt.getAttribute('data-city') : '',
        total: amount, lines: []
    });

    clearPaymentForm();
    saveAndRender();
    alert(tr('js.pay.savedLocal'));
}

function clearPaymentForm() {
    document.getElementById('payAmount').value = 0;
    document.getElementById('payInvoice').value = '';
    document.getElementById('payClient').value = '';
    document.getElementById('payInvoiceSelect').innerHTML = `<option value="">${tr('common.selectClientFirst')}</option>`;
    syncSearchableInputs();
}

// ============================================================
// STATEMENT
// ============================================================
async function loadStatementClient() {
    const clientSel = document.getElementById('stmtClient');
    if (!clientSel || !clientSel.value) return;

    const clientName = clientSel.value;
    const clientId = clientSel.options[clientSel.selectedIndex] ? clientSel.options[clientSel.selectedIndex].getAttribute('data-id') : '';

    const invSelect = document.getElementById('stmtInvoice');
    invSelect.innerHTML = `<option value="">${tr('common.loading')}</option>`;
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

    const localInvoices = savedTx.filter(item => item.type === 'Sale' && normKey(item.client) === normKey(clientName)).map(s => ({
        id: 'local_' + s.invoiceNo,
        invoiceNumber: s.invoiceNo,
        date: s.date,
        total: s.total,
        amountPaid: 0,
        lines: s.lines.map(l => ({ productName: l.product, qty: l.qty, price: l.price, disc: l.disc, netPrice: l.netPrice, total: l.netPrice })),
        isLocal: true
    }));

    const localPayments = savedTx.filter(item => item.type === 'Payment' && normKey(item.client) === normKey(clientName)).map(p => ({
        id: 'local_' + p.invoiceNo,
        reference: p.originalInvoiceNo,
        date: p.date,
        amount: p.total,
        isLocal: true
    }));

    const localReturns = savedTx.filter(item => item.type === 'Return' && normKey(item.client) === normKey(clientName)).map(r => ({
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
                invoiceNumber: tr('stmt.generalTx'),
                date: new Date().toISOString().split('T')[0],
                total: 0,
                amountPaid: 0,
                lines: [],
                isLocal: false
            });
        } else {
            invSelect.innerHTML = `<option value="">${tr('common.noInvoices')}</option>`;
            return;
        }
    }

    invSelect.innerHTML = `<option value="">${tr('common.selectInvoice')}</option>`;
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

    const isGeneral = inv.invoiceNumber === 'General Transactions' || inv.invoiceNumber === tr('stmt.generalTx') || inv.id === 'synthetic';

    const sourceBadge = isGeneral
        ? `<span class="badge bg-secondary">${tr('stmt.general')}</span>`
        : inv.isLocal
            ? `<span class="badge bg-warning text-dark">${tr('stmt.localUnsynced')}</span>`
            : `<span class="badge bg-success">${tr('stmt.server')}</span>`;
    document.getElementById('stmtInvSource').innerHTML = sourceBadge;

    const linesTbody = document.getElementById('stmtInvLines');
    linesTbody.innerHTML = '';

    if (isGeneral) {
        linesTbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">${tr('stmt.generalNoLines')}</td></tr>`;
    } else {
        inv.lines.forEach(l => {
            linesTbody.innerHTML += `<tr>
                <td>${escapeHtml(l.productName)}</td>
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
            <td>${tr('stmt.paymentAtInvoice')}</td>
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
        payTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">${tr('stmt.noPayments')}</td></tr>`;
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
        retTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">${tr('stmt.noReturns')}</td></tr>`;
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
    if (!thead) return;

    if (mode === 'sales') {
        thead.innerHTML = `
            <tr>
                <th>${tr('rep.col.date')}</th>
                <th>${tr('rep.col.invoice')}</th>
                <th>${tr('rep.col.client')}</th>
                <th class="text-end">${tr('rep.col.total')}</th>
                <th class="text-end">${tr('rep.col.paid')}</th>
                <th class="text-end">${tr('rep.col.returns')}</th>
                <th class="text-end" style="color: #dc3545;">${tr('rep.col.balance')}</th>
            </tr>`;
        const l1 = document.getElementById('lblCard1');
        const l2 = document.getElementById('lblCard2');
        if (l1) l1.innerText = tr('rep.totalSales');
        if (l2) l2.innerText = tr('rep.totalBalance');
    } else {
        thead.innerHTML = `
            <tr>
                <th>${tr('rep.col.client')}</th>
                <th class="text-center">${tr('rep.col.invoices')}</th>
                <th class="text-end">${tr('rep.col.totalBilled')}</th>
                <th class="text-end">${tr('rep.col.collected')}</th>
                <th class="text-end">${tr('rep.col.returns')}</th>
                <th class="text-end" style="color: #dc3545;">${tr('rep.col.outstanding')}</th>
            </tr>`;
        const l1 = document.getElementById('lblCard1');
        const l2 = document.getElementById('lblCard2');
        if (l1) l1.innerText = tr('rep.totalBilled');
        if (l2) l2.innerText = tr('rep.outstanding');
    }

    renderReportTable();
}

async function loadMyReports() {
    const tbody = document.getElementById('reportLines');
    const fromDate = document.getElementById('repFromDate').value;
    const toDate   = document.getElementById('repToDate').value;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-3"><div class="spinner-border spinner-border-sm text-primary"></div> ${tr('common.loading')}</td></tr>`;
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
        .filter(item => item.type === 'Sale' && inRange(item.date))
        .map(s => ({ date: s.date, invoiceNo: s.invoiceNo, client: s.client, clientAr: s.clientAr || '', total: s.total, paid: 0, returns: 0, isLocal: true }));
    const localPayments = savedTx
        .filter(item => item.type === 'Payment' && inRange(item.date))
        .map(p => ({ date: p.date, client: p.client, clientAr: p.clientAr || '', amount: p.total, isLocal: true }));
    const localReturns = savedTx
        .filter(item => item.type === 'Return' && inRange(item.date))
        .map(r => ({ date: r.date, client: r.client, clientAr: r.clientAr || '', amount: r.total, isLocal: true }));

    rawServerSales    = [...(data.sales    || []), ...localSales];
    rawServerBalances = data.balances || [];
    rawServerPayments = [...(data.payments || []), ...localPayments];
    rawServerReturns  = [...(data.returns  || []), ...localReturns];
    rawServerOpening  = data.openingBalances || {};

    if (rawServerSales.length === 0 && rawServerBalances.length === 0 &&
        rawServerPayments.length === 0 && rawServerReturns.length === 0) {
        if (serverError) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${tr('js.rep.error')}${serverError}</td></tr>`;
        } else {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">${tr('js.rep.noData')}${online ? tr('js.rep.serverOrLocal') : tr('js.rep.localOnly')}${tr('js.rep.forPeriod')}</td></tr>`;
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
            if (!matchesReportClientFilter(s.client)) return;
            const balColor = (s.total - s.paid) > 0.01 ? 'text-danger fw-bold' : 'text-success';
            totalSales += (s.total || 0);
            const icon = s.isLocal ? '📱' : '☁️';
            const dispClient = getClientDisplayByEnglishName(s.client, s.clientAr);

            tbody.innerHTML += `<tr>
                <td>${s.date}</td>
                <td><strong>${icon} ${s.invoiceNo}</strong></td>
                <td>${escapeHtml(dispClient)}</td>
                <td class="text-end text-dark">${(s.total || 0).toFixed(2)}</td>
                <td class="text-end text-success">${(s.paid || 0).toFixed(2)}</td>
                <td class="text-end text-warning text-dark">${(s.returns || 0).toFixed(2)}</td>
                <td class="text-end ${balColor}">${((s.total || 0) - (s.paid || 0)).toFixed(2)}</td>
            </tr>`;
        });
        document.getElementById('repTotalSales').innerText = totalSales.toFixed(2);
    } else {
        const grouped = {};
        function ensureClient(c, arFallback) {
            const key = normKey(c) || 'unknown';
            if (!grouped[key]) {
                grouped[key] = {
                    displayEnglish: c || 'Unknown',
                    arFallback: arFallback || '',
                    invoices: 0,
                    total: 0,
                    paid: 0,
                    returns: 0,
                    opening: rawServerOpening[key] || 0,
                    balance: 0
                };
            }
            return key;
        }

        rawServerSales.forEach(s => {
            if (!matchesReportClientFilter(s.client)) return;
            const c = ensureClient(s.client, s.clientAr);
            grouped[c].invoices += 1;
            grouped[c].total += (s.total || 0);
        });

        rawServerPayments.forEach(p => {
            if (!matchesReportClientFilter(p.client)) return;
            const c = ensureClient(p.client, p.clientAr);
            grouped[c].paid += p.amount;
        });

        rawServerReturns.forEach(r => {
            if (!matchesReportClientFilter(r.client)) return;
            const c = ensureClient(r.client, r.clientAr);
            grouped[c].returns += r.amount;
        });

        let totalSales = 0, totalBalance = 0;

        Object.keys(grouped).forEach(k => {
            grouped[k].balance = grouped[k].opening + grouped[k].total - grouped[k].paid - grouped[k].returns;
            totalSales   += grouped[k].total;
            totalBalance += grouped[k].balance;
        });

        document.getElementById('repTotalSales').innerText   = totalSales.toFixed(2);
        document.getElementById('repTotalBalance').innerText = totalBalance.toFixed(2);
        document.getElementById('reportSummary').style.display = 'flex';

        const sortedKeys = Object.keys(grouped).sort((a, b) => grouped[b].balance - grouped[a].balance);

        sortedKeys.forEach(k => {
            const g = grouped[k];
            const balColor = g.balance > 0.01 ? 'text-danger fw-bold' : 'text-success';
            const dispClient = getClientDisplayByEnglishName(g.displayEnglish, g.arFallback);

            tbody.innerHTML += `<tr>
                <td><strong>☁️ ${escapeHtml(dispClient)}</strong></td>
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
    savedTx.forEach((item, i) => {
        const cls = item.type === 'Sale' ? 'bg-success' : (item.type === 'Return' ? 'bg-warning text-dark' : 'bg-info');
        const dispClient = getClientDisplayByEnglishName(item.client, item.clientAr);
        tbody.innerHTML += `<tr>
            <td><span class="badge ${cls}">${item.type}</span></td>
            <td>${item.invoiceNo}</td><td>${escapeHtml(dispClient)}</td><td>${item.total.toFixed(2)}</td>
            <td><button class="btn btn-sm text-danger p-0" onclick="removeTx(${i})" title="Delete">✖</button></td>
        </tr>`;
    });
    const cnt = document.getElementById('savedCount');
    if (cnt) cnt.innerText = savedTx.length + tr('saved.badge');
}

function removeTx(i) {
    if (confirm(tr('js.saved.deleted'))) {
        savedTx.splice(i, 1);
        saveAndRender();
    }
}

function clearAll() {
    if (confirm(tr('js.saved.clearAll'))) {
        savedTx = [];
        saveAndRender();
    }
}

function exportExcel() {
    if (savedTx.length === 0) return alert(tr('js.noDataExport'));
    let excelData = [];

    savedTx.forEach(item => {
        const isSale = item.type === 'Sale';
        const isRet  = item.type === 'Return';
        const isPay  = item.type === 'Payment';
        const month  = new Date(item.date).getMonth();
        const quarter = "Q" + Math.ceil((month + 1) / 3);
        const monthName = new Date(item.date).toLocaleString(currentLang === 'ar' ? 'ar-EG' : 'default', { month: 'long' });

        if (isPay) {
            excelData.push({
                "qurter": quarter,
                "code": item.invoiceNo,
                "movement": 0,
                "Date": item.date,
                "Transaction": "Payments",
                "product": "Payment on Account",
                "quantity": 0,
                "Price": 0,
                "Discount": "0.00%",
                "netPrice": 0,
                "Arabic_name": item.clientAr,
                "InvoiceNo": item.invoiceNo,
                "Client": item.client,
                "discription": `Payment against Invoice ${item.invoiceNo}`,
                "super visor": currentRep.supervisor || "",
                "sales rep": currentRep.name,
                "cost": 0,
                "doc#": item.invoiceNo,
                "PaymentMethod": item.payType || "Cash",
                "returns": 0,
                "Paid": item.total,
                "requested_amount": 0,
                "totalof return": 0,
                "returns_price": 0,
                "returns_value": 0,
                "price_code": "MISC",
                "Sales": 0,
                "Governorate": item.governorate,
                "Region": item.region,
                "sales_net": 0,
                "Cost_net": 0,
                "Month": monthName,
                "AgingLimit": 90
            });
        } else {
            item.lines.forEach(line => {
                const prodName = line.productName || line.product || 'Unknown';
                const prodCode = line.productCode || '';
                const invRef   = item.invoiceNo;

                const finalCode      = prodCode ? prodCode : invRef;
                const finalPriceCode = isRet ? invRef : (prodName + invRef);

                const unitNetPrice  = line.qty > 0 ? (line.netPrice / line.qty) : line.price;
                const lineTotalCost = line.cost * line.qty;

                excelData.push({
                    "qurter": quarter, "code": finalCode, "movement": isSale ? -line.qty : line.qty,
                    "Date": item.date, "Transaction": isSale ? "Sales" : "Returns", "product": prodName,
                    "quantity": isSale ? line.qty : 0, "Price": line.price,
                    "Discount": isSale ? (line.disc + "%") : "0.00%",
                    "netPrice": isSale ? unitNetPrice : line.price, "Arabic_name": item.clientAr,
                    "InvoiceNo": item.invoiceNo, "Client": item.client,
                    "discription": isSale ? "Mobile App Sale" : "Return against " + item.originalInvoiceNo,
                    "super visor": currentRep.supervisor || "", "sales rep": currentRep.name, "cost": line.cost,
                    "doc#": item.invoiceNo, "PaymentMethod": isSale ? item.payType : "Credit", "returns": isRet ? line.qty : 0,
                    "Paid": 0,
                    "requested_amount": isSale ? (line.price * line.qty) : 0,
                    "totalof return": isRet ? line.total : 0, "returns_price": isRet ? line.price : 0,
                    "returns_value": isRet ? line.total : 0, "price_code": finalPriceCode,
                    "Sales": isSale ? line.netPrice : 0, "Governorate": item.governorate, "Region": item.region,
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
