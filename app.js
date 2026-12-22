(() => {
  'use strict';

  const STORAGE_KEYS = {
    CONFIG: 'classmark_config_v2',
    CATALOG: 'classmark_catalog_v3',
    MASTER_URL: 'classmark_master_url_v1',
    RECORDS: 'classmark_records_v1',
    ADMIN_TOKEN: 'classmark_admin_token_v1',
    ADMIN_ID: 'classmark_admin_id_v1'
  };

  const HTML_CFG = window.CLASSMARK_CONFIG || {};

  // Class 3 to 12 grading scale (below 33 -> No Grade)
  const DEFAULT_GRADING = {
    thresholds: [
      { grade: 'A1', min: 90 },
      { grade: 'A2', min: 80 },
      { grade: 'B1', min: 70 },
      { grade: 'B2', min: 60 },
      { grade: 'C1', min: 50 },
      { grade: 'C2', min: 40 },
      { grade: 'D', min: 33 }
    ],
    passThreshold: 33,
    requireSubjectPass: false
  };

  const DEFAULT_GRADE_ONLY_OPTIONS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D'];

  const DEFAULT_CATALOG = {
    sessions: ['2025-2026', '2026-2027', '2027-2028', '2028-2029'],
    examTypes: ['Monthly Test', 'Unit Test', 'First Term', 'Mid-Term', 'Second Term', 'Pre-Board', 'Final Term'],
    classes: [
      'Nursery', 'LKG', 'UKG',
      'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6',
      'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'
    ],
    gradeOnlyClasses: ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2'],
    gradeOnlyOptions: [...DEFAULT_GRADE_ONLY_OPTIONS],
    defaultMaxMarks: 100,
    examDefaultMax: {
      'Monthly Test': 25,
      'Unit Test': 25,
      'First Term': 50,
      'Mid-Term': 50,
      'Second Term': 50,
      'Pre-Board': 100,
      'Final Term': 100
    },
    examSubjectMax: {},
    subjects: [
      { name: 'Hindi', maxMarks: 100, allClasses: true, classes: [] },
      { name: 'English', maxMarks: 100, allClasses: true, classes: [] },
      { name: 'Maths', maxMarks: 100, allClasses: true, classes: [] },
      { name: 'EVS', maxMarks: 100, allClasses: false, classes: ['Class 1', 'Class 2'] },
      {
        name: 'Science',
        maxMarks: 100,
        allClasses: false,
        classes: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12']
      },
      {
        name: 'Social Studies',
        maxMarks: 100,
        allClasses: false,
        classes: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12']
      },
      {
        name: 'Computer',
        maxMarks: 100,
        allClasses: false,
        classes: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12']
      },
      {
        name: 'Sanskrit',
        maxMarks: 100,
        allClasses: false,
        classes: ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12']
      }
    ],
    grading: structuredCloneFallback(DEFAULT_GRADING),
    updatedAt: 0
  };

  const state = {
    config: loadJson(STORAGE_KEYS.CONFIG, { gasUrl: '', autoSync: true }),
    catalog: mergeCatalogDefaults(loadJson(STORAGE_KEYS.CATALOG, null)),
    masterSheetUrl: loadJson(STORAGE_KEYS.MASTER_URL, ''),
    records: loadJson(STORAGE_KEYS.RECORDS, []),
    remoteRecords: [],
    adminToken: loadSession(STORAGE_KEYS.ADMIN_TOKEN, ''),
    adminId: loadSession(STORAGE_KEYS.ADMIN_ID, ''),
    isAdminAuthenticated: false,
    activeView: 'teacher',
    editingContext: 'teacher',
    editingAdminExam: 'Mid-Term',
    selectedTeacherSubjects: new Set(),
    selectedTeacherComponents: {},
    lastTeacherClass: '',
    currentExam: null,
    sortBy: 'roll',
    studentFilterQuery: ''
  };

  const el = {
    sheetStatusBadge: document.getElementById('sheetStatusBadge'),
    sheetStatusText: document.getElementById('sheetStatusText'),
    navTeacherBtn: document.getElementById('navTeacherBtn'),
    navAdminBtn: document.getElementById('navAdminBtn'),
    adminLogoutBtn: document.getElementById('adminLogoutBtn'),

    syncToast: document.getElementById('syncToast'),
    syncBannerIcon: document.getElementById('syncBannerIcon'),
    syncBannerTitle: document.getElementById('syncBannerTitle'),
    syncBannerMessage: document.getElementById('syncBannerMessage'),
    syncSheetLink: document.getElementById('syncSheetLink'),
    dismissSyncBannerBtn: document.getElementById('dismissSyncBannerBtn'),

    setupSection: document.getElementById('setupSection'),
    teacherSavedDropdown: document.getElementById('teacherSavedDropdown'),
    loadSelectedRecordBtn: document.getElementById('loadSelectedRecordBtn'),
    refreshTeacherListBtn: document.getElementById('refreshTeacherListBtn'),
    setupForm: document.getElementById('setupForm'),
    loadSampleBtn: document.getElementById('loadSampleBtn'),
    sessionSelect: document.getElementById('sessionSelect'),
    examSelect: document.getElementById('examSelect'),
    classSelect: document.getElementById('classSelect'),
    sectionSelect: document.getElementById('sectionSelect'),
    studentCountInput: document.getElementById('studentCountInput'),
    teacherExamMaxDisplay: document.getElementById('teacherExamMaxDisplay'),
    existingMatchNotice: document.getElementById('existingMatchNotice'),
    existingMatchSource: document.getElementById('existingMatchSource'),
    loadMatchedBtn: document.getElementById('loadMatchedBtn'),
    teacherSubjectsClassLabel: document.getElementById('teacherSubjectsClassLabel'),
    teacherSubjectsHint: document.getElementById('teacherSubjectsHint'),
    gradeComponentPresetBar: document.getElementById('gradeComponentPresetBar'),
    presetOralWrittenBtn: document.getElementById('presetOralWrittenBtn'),
    presetOralOnlyBtn: document.getElementById('presetOralOnlyBtn'),
    presetWrittenOnlyBtn: document.getElementById('presetWrittenOnlyBtn'),
    teacherSubjectsGrid: document.getElementById('teacherSubjectsGrid'),
    selectAllSubjectsBtn: document.getElementById('selectAllSubjectsBtn'),
    deselectAllSubjectsBtn: document.getElementById('deselectAllSubjectsBtn'),
    setupError: document.getElementById('setupError'),
    teacherSelectionSummary: document.getElementById('teacherSelectionSummary'),
    openEntryFormBtn: document.getElementById('openEntryFormBtn'),

    marksSection: document.getElementById('marksSection'),
    backFromMarksBtn: document.getElementById('backFromMarksBtn'),
    marksModeBadge: document.getElementById('marksModeBadge'),
    marksHeaderTitle: document.getElementById('marksHeaderTitle'),
    marksHeaderMeta: document.getElementById('marksHeaderMeta'),
    printTitle: document.getElementById('printTitle'),
    printSubtitle: document.getElementById('printSubtitle'),
    addRowBtn: document.getElementById('addRowBtn'),
    addFiveRowsBtn: document.getElementById('addFiveRowsBtn'),
    toggleSortBtn: document.getElementById('toggleSortBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    printSheetBtn: document.getElementById('printSheetBtn'),
    saveMarksBtn: document.getElementById('saveMarksBtn'),
    addRowBottomBtn: document.getElementById('addRowBottomBtn'),
    saveMarksBottomBtn: document.getElementById('saveMarksBottomBtn'),
    bottomRowCountLabel: document.getElementById('bottomRowCountLabel'),
    kpiLabel1: document.getElementById('kpiLabel1'),
    kpiLabel2: document.getElementById('kpiLabel2'),
    kpiLabel3: document.getElementById('kpiLabel3'),
    kpiLabel4: document.getElementById('kpiLabel4'),
    kpiStudents: document.getElementById('kpiStudents'),
    kpiAverage: document.getElementById('kpiAverage'),
    kpiHighest: document.getElementById('kpiHighest'),
    kpiPassFail: document.getElementById('kpiPassFail'),
    studentSearchInput: document.getElementById('studentSearchInput'),
    tableTipText: document.getElementById('tableTipText'),
    lastSavedLabel: document.getElementById('lastSavedLabel'),
    marksTableHead: document.getElementById('marksTableHead'),
    marksTableBody: document.getElementById('marksTableBody'),
    marksValidationError: document.getElementById('marksValidationError'),

    adminSection: document.getElementById('adminSection'),
    adminCurrentIdLabel: document.getElementById('adminCurrentIdLabel'),
    adminSyncFromSheetsBtn: document.getElementById('adminSyncFromSheetsBtn'),
    adminOpenTeacherBtn: document.getElementById('adminOpenTeacherBtn'),
    adminTabRecords: document.getElementById('adminTabRecords'),
    adminTabCatalog: document.getElementById('adminTabCatalog'),
    adminTabSettings: document.getElementById('adminTabSettings'),

    adminKpiClasses: document.getElementById('adminKpiClasses'),
    adminKpiSynced: document.getElementById('adminKpiSynced'),
    adminKpiStudents: document.getElementById('adminKpiStudents'),
    adminKpiSubjects: document.getElementById('adminKpiSubjects'),
    adminFilterSession: document.getElementById('adminFilterSession'),
    adminFilterExam: document.getElementById('adminFilterExam'),
    adminSearchInput: document.getElementById('adminSearchInput'),
    adminRecordsBody: document.getElementById('adminRecordsBody'),

    adminNewSubjectName: document.getElementById('adminNewSubjectName'),
    adminNewSubjectScope: document.getElementById('adminNewSubjectScope'),
    adminAddSubjectBtn: document.getElementById('adminAddSubjectBtn'),
    adminEditingExamSelect: document.getElementById('adminEditingExamSelect'),
    adminBulkExamMaxInput: document.getElementById('adminBulkExamMaxInput'),
    adminApplyBulkExamMaxBtn: document.getElementById('adminApplyBulkExamMaxBtn'),
    adminSubjectsList: document.getElementById('adminSubjectsList'),

    adminNewExamInput: document.getElementById('adminNewExamInput'),
    adminNewExamDefaultMax: document.getElementById('adminNewExamDefaultMax'),
    adminAddExamBtn: document.getElementById('adminAddExamBtn'),
    adminExamsList: document.getElementById('adminExamsList'),
    adminNewSessionInput: document.getElementById('adminNewSessionInput'),
    adminAddSessionBtn: document.getElementById('adminAddSessionBtn'),
    adminSessionsList: document.getElementById('adminSessionsList'),
    adminNewClassInput: document.getElementById('adminNewClassInput'),
    adminAddClassBtn: document.getElementById('adminAddClassBtn'),
    adminClassesList: document.getElementById('adminClassesList'),
    adminGradeOnlyClassesList: document.getElementById('adminGradeOnlyClassesList'),
    adminGradeOnlyOptionsInput: document.getElementById('adminGradeOnlyOptionsInput'),
    adminDefaultMaxInput: document.getElementById('adminDefaultMaxInput'),
    gradingScaleEditor: document.getElementById('gradingScaleEditor'),
    requireSubjectPassCheckbox: document.getElementById('requireSubjectPassCheckbox'),
    resetGradingBtn: document.getElementById('resetGradingBtn'),
    adminMasterSheetLink: document.getElementById('adminMasterSheetLink'),
    adminSaveCatalogBtn: document.getElementById('adminSaveCatalogBtn'),
    adminCatalogStatus: document.getElementById('adminCatalogStatus'),

    htmlConfigNotice: document.getElementById('htmlConfigNotice'),
    gasUrlInput: document.getElementById('gasUrlInput'),
    testConnectionBtn: document.getElementById('testConnectionBtn'),
    connectionTestMsg: document.getElementById('connectionTestMsg'),
    autoSyncCheckbox: document.getElementById('autoSyncCheckbox'),
    saveSheetsConfigBtn: document.getElementById('saveSheetsConfigBtn'),

    adminCurrentPasswordInput: document.getElementById('adminCurrentPasswordInput'),
    adminNewIdInput: document.getElementById('adminNewIdInput'),
    adminNewPasswordInput: document.getElementById('adminNewPasswordInput'),
    adminConfirmPasswordInput: document.getElementById('adminConfirmPasswordInput'),
    adminCredsMsg: document.getElementById('adminCredsMsg'),
    saveAdminCredsBtn: document.getElementById('saveAdminCredsBtn'),

    adminLoginModal: document.getElementById('adminLoginModal'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    loginAdminId: document.getElementById('loginAdminId'),
    loginAdminPassword: document.getElementById('loginAdminPassword'),
    loginGasUrlGroup: document.getElementById('loginGasUrlGroup'),
    loginGasUrlInput: document.getElementById('loginGasUrlInput'),
    adminLoginError: document.getElementById('adminLoginError')
  };

  // -------------------------
  // Initialization
  // -------------------------
  function init() {
    bindEvents();
    renderTeacherDropdowns();
    selectAllVisibleSubjectsForCurrentClass(true);
    renderTeacherSubjectsGrid();
    renderTeacherSavedDropdown();
    updateTargetPreview();
    updateTeacherExamMaxDisplay();
    checkExistingMatchNotice();
    updateHeaderStatus();
    updateAuthNavUi();

    if (getActiveGasUrl() || isHostedInAppsScript()) {
      restoreAdminSessionIfValid();
      fetchRemoteBootstrap();
    }
  }

  function bindEvents() {
    el.navTeacherBtn.addEventListener('click', () => switchView('teacher'));
    el.navAdminBtn.addEventListener('click', handleAdminNavClick);
    el.adminLogoutBtn.addEventListener('click', handleAdminLogout);

    el.adminLoginForm.addEventListener('submit', handleAdminLoginSubmit);
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal('adminLoginModal');
    });

    el.sessionSelect.addEventListener('change', () => {
      updateTargetPreview();
      checkExistingMatchNotice();
    });
    el.sectionSelect.addEventListener('change', () => {
      updateTargetPreview();
      checkExistingMatchNotice();
    });
    el.examSelect.addEventListener('change', () => {
      updateTeacherExamMaxDisplay();
      renderTeacherSubjectsGrid();
      updateTargetPreview();
      checkExistingMatchNotice();
    });
    el.classSelect.addEventListener('change', () => {
      selectAllVisibleSubjectsForCurrentClass(true);
      updateTeacherExamMaxDisplay();
      renderTeacherSubjectsGrid();
      updateTargetPreview();
      checkExistingMatchNotice();
    });

    el.loadSelectedRecordBtn.addEventListener('click', handleLoadFromTeacherDropdown);
    el.refreshTeacherListBtn.addEventListener('click', () => fetchRemoteBootstrap(true));
    el.loadMatchedBtn.addEventListener('click', handleLoadMatchedRecord);
    el.selectAllSubjectsBtn.addEventListener('click', () => {
      getVisibleSubjectsForClass(el.classSelect.value).forEach((s) => state.selectedTeacherSubjects.add(s.name));
      renderTeacherSubjectsGrid();
    });
    el.deselectAllSubjectsBtn.addEventListener('click', () => {
      getVisibleSubjectsForClass(el.classSelect.value).forEach((s) => state.selectedTeacherSubjects.delete(s.name));
      renderTeacherSubjectsGrid();
    });
    el.presetOralWrittenBtn.addEventListener('click', () => applyComponentsPreset(['Oral', 'Written']));
    el.presetOralOnlyBtn.addEventListener('click', () => applyComponentsPreset(['Oral']));
    el.presetWrittenOnlyBtn.addEventListener('click', () => applyComponentsPreset(['Written']));
    el.loadSampleBtn.addEventListener('click', loadSampleClass);
    el.setupForm.addEventListener('submit', handleSetupSubmit);

    el.backFromMarksBtn.addEventListener('click', () => {
      switchView(state.editingContext === 'admin' && state.isAdminAuthenticated ? 'admin' : 'teacher');
    });
    el.addRowBtn.addEventListener('click', () => addStudentRows(1));
    el.addFiveRowsBtn.addEventListener('click', () => addStudentRows(5));
    el.addRowBottomBtn.addEventListener('click', () => addStudentRows(1));
    el.toggleSortBtn.addEventListener('click', toggleSortOrder);
    el.exportCsvBtn.addEventListener('click', exportCurrentCsv);
    el.printSheetBtn.addEventListener('click', () => window.print());
    el.saveMarksBtn.addEventListener('click', handleSaveAndSync);
    el.saveMarksBottomBtn.addEventListener('click', handleSaveAndSync);
    el.studentSearchInput.addEventListener('input', () => {
      state.studentFilterQuery = el.studentSearchInput.value.trim().toLowerCase();
      applyStudentRowFilter();
    });
    el.dismissSyncBannerBtn.addEventListener('click', () => el.syncToast.classList.add('hidden'));

    document.querySelectorAll('.admin-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchAdminTab(tab.dataset.adminTab));
    });
    el.adminOpenTeacherBtn.addEventListener('click', () => switchView('teacher'));
    el.adminSyncFromSheetsBtn.addEventListener('click', () => fetchRemoteBootstrap(true));

    el.adminFilterSession.addEventListener('change', renderAdminRecordsTable);
    el.adminFilterExam.addEventListener('change', renderAdminRecordsTable);
    el.adminSearchInput.addEventListener('input', renderAdminRecordsTable);

    el.adminAddSubjectBtn.addEventListener('click', handleAdminAddSubject);
    el.adminNewSubjectName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAdminAddSubject();
      }
    });
    el.adminEditingExamSelect.addEventListener('change', () => {
      state.editingAdminExam = el.adminEditingExamSelect.value;
      el.adminBulkExamMaxInput.value = getExamDefaultMax(state.editingAdminExam);
      renderAdminSubjectsList();
    });
    el.adminApplyBulkExamMaxBtn.addEventListener('click', handleApplyBulkExamMax);

    el.adminAddExamBtn.addEventListener('click', handleAdminAddExam);
    el.adminNewExamInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAdminAddExam();
      }
    });
    el.adminAddSessionBtn.addEventListener('click', handleAdminAddSession);
    el.adminAddClassBtn.addEventListener('click', handleAdminAddClass);
    el.resetGradingBtn.addEventListener('click', resetGradingDefaults);
    el.adminSaveCatalogBtn.addEventListener('click', handleAdminSaveCatalog);

    el.testConnectionBtn.addEventListener('click', testGasConnection);
    el.saveSheetsConfigBtn.addEventListener('click', saveSheetsConfig);
    el.saveAdminCredsBtn.addEventListener('click', handleSaveAdminCreds);
  }

  // -------------------------
  // View & Server-Side Admin Auth
  // -------------------------
  function switchView(view) {
    state.activeView = view;
    el.setupSection.classList.toggle('hidden', view !== 'teacher');
    el.marksSection.classList.toggle('hidden', view !== 'marks');
    el.adminSection.classList.toggle('hidden', view !== 'admin');

    el.navTeacherBtn.classList.toggle('btn-nav-active', view === 'teacher');
    el.navAdminBtn.classList.toggle('btn-nav-active', view === 'admin');

    if (view === 'teacher') {
      el.syncSheetLink.classList.add('hidden');
      renderTeacherDropdowns();
      updateTeacherExamMaxDisplay();
      renderTeacherSubjectsGrid();
      renderTeacherSavedDropdown();
      updateTargetPreview();
      checkExistingMatchNotice();
    } else if (view === 'admin') {
      renderAdminDashboard();
    }
  }

  function handleAdminNavClick() {
    if (state.isAdminAuthenticated && state.adminToken) {
      switchView('admin');
      return;
    }

    el.adminLoginError.classList.add('hidden');
    el.loginAdminId.value = '';
    el.loginAdminPassword.value = '';
    const needsUrl = !isHostedInAppsScript() && !getActiveGasUrl();
    el.loginGasUrlGroup.classList.toggle('hidden', !needsUrl);
    if (needsUrl) el.loginGasUrlInput.value = '';

    el.adminLoginModal.classList.remove('hidden');
    setTimeout(() => el.loginAdminId.focus(), 50);
  }

  async function restoreAdminSessionIfValid() {
    if (!state.adminToken) return;
    try {
      const res = await callBackend('verifyToken', { token: state.adminToken });
      if (res && res.ok && res.valid) {
        state.isAdminAuthenticated = true;
        updateAuthNavUi();
      } else {
        clearAdminSession();
      }
    } catch (e) {
      clearAdminSession();
    }
  }

  async function handleAdminLoginSubmit(e) {
    e.preventDefault();
    el.adminLoginError.classList.add('hidden');

    const id = el.loginAdminId.value.trim();
    const pw = el.loginAdminPassword.value;

    if (!id || !pw) {
      el.adminLoginError.textContent = 'Please enter both Admin ID and Password.';
      el.adminLoginError.classList.remove('hidden');
      return;
    }

    let enteredUrl = '';
    if (!isHostedInAppsScript() && !getActiveGasUrl()) {
      enteredUrl = el.loginGasUrlInput.value.trim();
      if (!enteredUrl) {
        el.adminLoginError.textContent = 'Please enter your Google Apps Script Web App URL.';
        el.adminLoginError.classList.remove('hidden');
        return;
      }
    }

    const submitBtn = el.adminLoginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying...';

    try {
      const targetUrl = enteredUrl || getActiveGasUrl();
      const res = await callBackend('verifyAdmin', { adminId: id, password: pw }, targetUrl);

      if (!res || !res.ok || !res.authenticated || !res.token) {
        throw new Error((res && res.error) || 'Invalid Admin ID or Password.');
      }

      if (enteredUrl) {
        state.config.gasUrl = enteredUrl;
        saveJson(STORAGE_KEYS.CONFIG, state.config);
        updateHeaderStatus('connected');
      }

      state.isAdminAuthenticated = true;
      state.adminToken = res.token;
      state.adminId = res.adminId || id;
      saveSession(STORAGE_KEYS.ADMIN_TOKEN, state.adminToken);
      saveSession(STORAGE_KEYS.ADMIN_ID, state.adminId);

      closeModal('adminLoginModal');
      updateAuthNavUi();
      switchView('admin');
      fetchRemoteBootstrap(false);
    } catch (err) {
      el.adminLoginError.textContent = err && err.message ? err.message : String(err);
      el.adminLoginError.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  }

  function clearAdminSession() {
    state.isAdminAuthenticated = false;
    state.adminToken = '';
    state.adminId = '';
    saveSession(STORAGE_KEYS.ADMIN_TOKEN, '');
    saveSession(STORAGE_KEYS.ADMIN_ID, '');
    updateAuthNavUi();
  }

  function handleAdminLogout() {
    clearAdminSession();
    state.editingContext = 'teacher';
    switchView('teacher');
  }

  function updateAuthNavUi() {
    if (state.isAdminAuthenticated) {
      el.navAdminBtn.textContent = `Admin Dashboard (${state.adminId || 'Admin'})`;
      el.adminLogoutBtn.classList.remove('hidden');
      el.adminCurrentIdLabel.textContent = state.adminId || 'Admin';
    } else {
      el.navAdminBtn.textContent = 'Admin Login';
      el.adminLogoutBtn.classList.add('hidden');
    }
  }

  function switchAdminTab(tabKey) {
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      const isMatch = btn.dataset.adminTab === tabKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    el.adminTabRecords.classList.toggle('hidden', tabKey !== 'records');
    el.adminTabCatalog.classList.toggle('hidden', tabKey !== 'catalog');
    el.adminTabSettings.classList.toggle('hidden', tabKey !== 'settings');
  }

  // -------------------------
  // Backend Communication (via api.js)
  // -------------------------
  function getActiveGasUrl() {
    if (window.ClassMarkAPI) {
      return window.ClassMarkAPI.getScriptUrl();
    }
    const adminUrl = (state.config.gasUrl || '').trim();
    if (adminUrl) return adminUrl;
    return String(HTML_CFG.GOOGLE_SCRIPT_URL || '').trim();
  }

  function isHostedInAppsScript() {
    return window.ClassMarkAPI
      ? window.ClassMarkAPI.isHostedInAppsScript()
      : (typeof window.google !== 'undefined' && window.google.script && window.google.script.run);
  }

  async function callBackend(action, payloadObj, overrideUrl) {
    if (!window.ClassMarkAPI) {
      throw new Error('api.js failed to load. Ensure api.js is uploaded alongside index.html.');
    }
    return window.ClassMarkAPI.call(action, payloadObj, overrideUrl);
  }

  async function fetchRemoteBootstrap(notifyUser = false) {
    if (!isHostedInAppsScript() && !getActiveGasUrl()) return;

    try {
      const [cfgRes, recRes] = await Promise.all([
        callBackend('getConfig'),
        callBackend('listAllRecords')
      ]);

      if (!cfgRes || !cfgRes.ok) {
        throw new Error((cfgRes && cfgRes.error) || 'Failed to read Master Config from Google Sheets.');
      }
      if (!recRes || !recRes.ok) {
        throw new Error((recRes && recRes.error) || 'Failed to list records from Google Sheets.');
      }

      if (cfgRes.masterSheetUrl) {
        state.masterSheetUrl = cfgRes.masterSheetUrl;
        saveJson(STORAGE_KEYS.MASTER_URL, state.masterSheetUrl);
        updateMasterSheetLink();
      }
      if (cfgRes.hasConfig && cfgRes.config) {
        const remoteTs = Number(cfgRes.config.updatedAt) || 0;
        const localTs = Number(state.catalog.updatedAt) || 0;
        if (localTs === 0 || remoteTs >= localTs) {
          state.catalog = mergeCatalogDefaults(cfgRes.config);
          saveJson(STORAGE_KEYS.CATALOG, state.catalog);
          renderTeacherDropdowns();
          selectAllVisibleSubjectsForCurrentClass(false);
          updateTeacherExamMaxDisplay();
          renderTeacherSubjectsGrid();
          if (state.activeView === 'admin') {
            renderAdminCatalogEditors();
          }
        }
      }

      if (Array.isArray(recRes.records)) {
        state.remoteRecords = recRes.records.map((r) => ({
          ...r,
          id: buildRecordId(r.session, r.examType, r.className, r.section),
          isRemoteSummary: true
        }));
        renderTeacherSavedDropdown();
        checkExistingMatchNotice();
        if (state.activeView === 'admin') {
          renderAdminRecordsTable();
          updateAdminKpis();
        }
      }

      updateHeaderStatus('connected');
      if (notifyUser) {
        showSyncBanner('success', 'Refreshed Successfully', 'Connected to Google Sheets & synced Master Config.', null);
      }
    } catch (err) {
      updateHeaderStatus('error');
      if (notifyUser) {
        showSyncBanner('error', 'Google Sheets Connection Error', err.message || String(err), null);
      }
    }
  }

  // -------------------------
  // Class Mode, Subject Visibility & Exam-Wise Max Helpers
  // -------------------------
  function isGradeOnlyClass(className) {
    const list = state.catalog.gradeOnlyClasses || DEFAULT_CATALOG.gradeOnlyClasses;
    return list.includes(className);
  }

  function isSubjectVisibleToClass(subject, className) {
    if (!subject) return false;
    if (subject.allClasses !== false) return true;
    return Array.isArray(subject.classes) && subject.classes.includes(className);
  }

  function getVisibleSubjectsForClass(className) {
    return state.catalog.subjects.filter((s) => isSubjectVisibleToClass(s, className));
  }

  function getExamDefaultMax(examType) {
    const map = state.catalog.examDefaultMax || {};
    if (Number(map[examType]) > 0) return Number(map[examType]);
    return Number(state.catalog.defaultMaxMarks) || 100;
  }

  function getSubjectMaxForExam(subject, examType) {
    const examOverrides = (state.catalog.examSubjectMax || {})[examType];
    if (examOverrides && Number(examOverrides[subject.name]) > 0) {
      return Number(examOverrides[subject.name]);
    }
    const examDef = (state.catalog.examDefaultMax || {})[examType];
    if (Number(examDef) > 0) return Number(examDef);
    return Number(subject.maxMarks) || Number(state.catalog.defaultMaxMarks) || 100;
  }

  function setSubjectMaxForExam(subjectName, examType, maxVal) {
    if (!state.catalog.examSubjectMax) state.catalog.examSubjectMax = {};
    if (!state.catalog.examSubjectMax[examType]) state.catalog.examSubjectMax[examType] = {};
    state.catalog.examSubjectMax[examType][subjectName] = Number(maxVal);
  }

  function getPresetClassesList(scopeKey) {
    const all = state.catalog.classes;
    if (scopeKey === 'nurseryToUkg') {
      return all.filter((c) => ['Nursery', 'LKG', 'UKG', 'KG', 'Prep'].includes(c));
    }
    if (scopeKey === '1to2') {
      return all.filter((c) => ['Class 1', 'Class 2'].includes(c));
    }
    if (scopeKey === '3to12') {
      return all.filter((c) => {
        const m = c.match(/\d+/);
        return m && Number(m[0]) >= 3;
      });
    }
    if (scopeKey === '5plus') {
      return all.filter((c) => {
        const m = c.match(/\d+/);
        return m && Number(m[0]) >= 5;
      });
    }
    return [...all];
  }

  // -------------------------
  // Teacher Setup & Dropdowns
  // -------------------------
  function renderTeacherDropdowns() {
    fillSelectPreserve(el.sessionSelect, state.catalog.sessions, '2026-2027');
    fillSelectPreserve(el.examSelect, state.catalog.examTypes, 'Mid-Term');
    fillSelectPreserve(el.classSelect, state.catalog.classes, 'Class 1');
  }

  function fillSelectPreserve(selectEl, items, preferredDefault) {
    const prevVal = selectEl.value;
    selectEl.innerHTML = '';
    items.forEach((item) => {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = item;
      selectEl.appendChild(opt);
    });
    if (prevVal && items.includes(prevVal)) {
      selectEl.value = prevVal;
    } else if (preferredDefault && items.includes(preferredDefault)) {
      selectEl.value = preferredDefault;
    } else if (items.length > 0) {
      selectEl.value = items[0];
    }
  }

  function selectAllVisibleSubjectsForCurrentClass(forceReset) {
    const cls = el.classSelect.value;
    const visible = getVisibleSubjectsForClass(cls);
    const gradeOnly = isGradeOnlyClass(cls);
    if (forceReset || state.lastTeacherClass !== cls) {
      state.selectedTeacherSubjects = new Set(visible.map((s) => s.name));
      state.lastTeacherClass = cls;
    }
    if (gradeOnly) {
      visible.forEach((s) => {
        if (!Array.isArray(state.selectedTeacherComponents[s.name]) || state.selectedTeacherComponents[s.name].length === 0) {
          state.selectedTeacherComponents[s.name] = ['Oral', 'Written'];
        }
      });
    }
  }

  function updateTeacherExamMaxDisplay() {
    const selectedClass = el.classSelect.value;
    const examType = el.examSelect.value;
    if (isGradeOnlyClass(selectedClass)) {
      el.teacherExamMaxDisplay.textContent = 'Grades Only (No Marks)';
      el.openEntryFormBtn.textContent = 'Open Grades Entry Sheet →';
    } else {
      const defMax = getExamDefaultMax(examType);
      el.teacherExamMaxDisplay.textContent = `${defMax} Marks (${examType}) • A1–D Scale`;
      el.openEntryFormBtn.textContent = 'Open Marks Entry Sheet →';
    }
  }

  function renderTeacherSubjectsGrid() {
    el.teacherSubjectsGrid.innerHTML = '';
    const selectedClass = el.classSelect.value;
    const selectedExam = el.examSelect.value;
    const gradeOnly = isGradeOnlyClass(selectedClass);
    const visibleSubjects = getVisibleSubjectsForClass(selectedClass);

    el.teacherSubjectsClassLabel.textContent = selectedClass || 'Selected Class';
    el.teacherSubjectsHint.textContent = gradeOnly
      ? `${selectedClass} uses Grade-Only assessment (A1–D). Select Oral and/or Written under each subject.`
      : `Showing subjects for ${selectedClass} with ${selectedExam} max marks (A1–D grading below 33: No Grade).`;
    el.gradeComponentPresetBar.classList.toggle('hidden', !gradeOnly);

    if (!visibleSubjects.length) {
      const msg = document.createElement('p');
      msg.className = 'muted small';
      msg.textContent = `No subjects are assigned to ${selectedClass} yet. Ask Admin to enable subjects for this class.`;
      el.teacherSubjectsGrid.appendChild(msg);
      return;
    }

    visibleSubjects.forEach((sub) => {
      const examMax = getSubjectMaxForExam(sub, selectedExam);
      const isChecked = state.selectedTeacherSubjects.has(sub.name);

      if (gradeOnly) {
        const comps = getSelectedComponentsForSubject(sub.name);
        const card = document.createElement('div');
        card.className = `subject-card-stack${isChecked ? ' checked' : ''}`;

        const top = document.createElement('label');
        top.className = 'subject-card-top';

        const left = document.createElement('span');
        left.className = 'subject-check-left';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = isChecked;
        cb.addEventListener('change', () => {
          if (cb.checked) {
            state.selectedTeacherSubjects.add(sub.name);
            if (getSelectedComponentsForSubject(sub.name).length === 0) {
              state.selectedTeacherComponents[sub.name] = ['Oral', 'Written'];
            }
          } else {
            state.selectedTeacherSubjects.delete(sub.name);
          }
          renderTeacherSubjectsGrid();
          el.setupError.classList.add('hidden');
        });

        const title = document.createElement('span');
        title.textContent = sub.name;
        left.append(cb, title);

        const maxTag = document.createElement('span');
        maxTag.className = 'subject-max-tag';
        maxTag.textContent = 'Grade Only';
        top.append(left, maxTag);

        const compRow = document.createElement('div');
        compRow.className = 'subject-comp-row';

        ['Oral', 'Written'].forEach((compName) => {
          const isCompOn = comps.includes(compName);
          const compLbl = document.createElement('label');
          compLbl.className = `comp-pill-check${isCompOn ? ' active' : ''}`;

          const compCb = document.createElement('input');
          compCb.type = 'checkbox';
          compCb.checked = isCompOn;
          compCb.addEventListener('change', () => {
            const set = new Set(getSelectedComponentsForSubject(sub.name));
            if (compCb.checked) {
              set.add(compName);
              state.selectedTeacherSubjects.add(sub.name);
            } else {
              set.delete(compName);
            }
            const order = ['Oral', 'Written'].filter((c) => set.has(c));
            state.selectedTeacherComponents[sub.name] = order;
            if (order.length === 0) {
              state.selectedTeacherSubjects.delete(sub.name);
            }
            renderTeacherSubjectsGrid();
            el.setupError.classList.add('hidden');
          });

          const compText = document.createElement('span');
          compText.textContent = compName;
          compLbl.append(compCb, compText);
          compRow.appendChild(compLbl);
        });

        card.append(top, compRow);
        el.teacherSubjectsGrid.appendChild(card);
      } else {
        const card = document.createElement('label');
        card.className = `subject-check-card${isChecked ? ' checked' : ''}`;

        const left = document.createElement('span');
        left.className = 'subject-check-left';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = isChecked;
        cb.addEventListener('change', () => {
          if (cb.checked) {
            state.selectedTeacherSubjects.add(sub.name);
          } else {
            state.selectedTeacherSubjects.delete(sub.name);
          }
          card.classList.toggle('checked', cb.checked);
          el.setupError.classList.add('hidden');
        });

        const title = document.createElement('span');
        title.textContent = sub.name;
        left.append(cb, title);

        const maxTag = document.createElement('span');
        maxTag.className = 'subject-max-tag';
        maxTag.textContent = `Max: ${examMax}`;

        card.append(left, maxTag);
        el.teacherSubjectsGrid.appendChild(card);
      }
    });
  }

  function getSelectedComponentsForSubject(subjectName) {
    const val = state.selectedTeacherComponents[subjectName];
    if (Array.isArray(val)) return val;
    return ['Oral', 'Written'];
  }

  function applyComponentsPreset(components) {
    getVisibleSubjectsForClass(el.classSelect.value).forEach((s) => {
      state.selectedTeacherSubjects.add(s.name);
      state.selectedTeacherComponents[s.name] = [...components];
    });
    renderTeacherSubjectsGrid();
    el.setupError.classList.add('hidden');
  }

  function getGradeOnlyColumns(subjects) {
    const cols = [];
    subjects.forEach((sub) => {
      const comps = Array.isArray(sub.components) && sub.components.length > 0
        ? sub.components
        : ['Oral', 'Written'];
      comps.forEach((comp) => {
        cols.push({
          subjectName: sub.name,
          component: comp,
          key: comp === 'Grade' ? sub.name : `${sub.name}::${comp}`
        });
      });
    });
    return cols;
  }

  function normalizeGradeOnlyExam(exam) {
    if (!exam || exam.entryMode !== 'grades' || !Array.isArray(exam.subjects)) return;
    exam.subjects.forEach((sub) => {
      if (!Array.isArray(sub.components) || sub.components.length === 0 || (sub.components.length === 1 && sub.components[0] === 'Grade')) {
        sub.components = ['Oral', 'Written'];
        if (Array.isArray(exam.students)) {
          exam.students.forEach((st) => {
            if (st.grades && st.grades[sub.name] && !st.grades[`${sub.name}::Written`]) {
              st.grades[`${sub.name}::Written`] = st.grades[sub.name];
            }
            if (st.absent && st.absent[sub.name] && !st.absent[`${sub.name}::Written`]) {
              st.absent[`${sub.name}::Written`] = true;
            }
          });
        }
      }
    });
  }

  function getCombinedRecords() {
    const map = new Map();

    state.records.forEach((rec) => {
      map.set(rec.id, { ...rec, source: rec.syncInfo ? 'both' : 'local' });
    });

    state.remoteRecords.forEach((rem) => {
      if (map.has(rem.id)) {
        const existing = map.get(rem.id);
        existing.source = 'both';
        if (!existing.syncInfo && rem.sheetUrl) {
          existing.syncInfo = {
            spreadsheetId: rem.spreadsheetId,
            spreadsheetName: rem.spreadsheetName,
            spreadsheetUrl: rem.spreadsheetUrl,
            sheetName: rem.sheetName,
            sheetUrl: rem.sheetUrl,
            syncedAt: rem.lastUpdated
          };
        }
      } else {
        map.set(rem.id, { ...rem, source: 'remote' });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const tA = a.savedAt || a.lastUpdated || '';
      const tB = b.savedAt || b.lastUpdated || '';
      return tB.localeCompare(tA);
    });
  }

  function renderTeacherSavedDropdown() {
    const combined = getCombinedRecords();
    const prev = el.teacherSavedDropdown.value;
    el.teacherSavedDropdown.innerHTML = '<option value="">-- Select Saved Session / Exam / Class --</option>';

    combined.forEach((rec) => {
      const opt = document.createElement('option');
      opt.value = rec.id;
      const sec = rec.section ? ` - ${rec.section}` : '';
      const count = rec.students ? rec.students.length : (rec.studentCount || 0);
      const modeTag = (rec.entryMode === 'grades' || isGradeOnlyClass(rec.className)) ? 'Grades' : 'Marks';
      opt.textContent = `${rec.session} | ${rec.examType} | ${rec.className}${sec} (${count} students • ${modeTag})`;
      el.teacherSavedDropdown.appendChild(opt);
    });

    if (prev) el.teacherSavedDropdown.value = prev;
  }

  function updateTargetPreview() {
    const session = el.sessionSelect.value || 'Session';
    const exam = el.examSelect.value || 'Exam';
    const className = el.classSelect.value || 'Class';
    const section = el.sectionSelect.value || '';
    const secLabel = section ? ` (Sec ${section})` : '';
    const modeLabel = isGradeOnlyClass(className) ? 'Grades Only (No Marks)' : 'Marks + A1–D Grades';
    el.teacherSelectionSummary.textContent = `${className}${secLabel} • ${exam} • ${session} • ${modeLabel}`;
  }

  function checkExistingMatchNotice() {
    const id = buildRecordId(
      el.sessionSelect.value,
      el.examSelect.value,
      el.classSelect.value,
      el.sectionSelect.value
    );

    const match = getCombinedRecords().find((r) => r.id === id);
    if (match) {
      const count = match.students ? match.students.length : (match.studentCount || 0);
      el.existingMatchSource.textContent = `(${count} students saved)`;
      el.existingMatchNotice.classList.remove('hidden');
      el.existingMatchNotice.dataset.recordId = id;
    } else {
      el.existingMatchNotice.classList.add('hidden');
      delete el.existingMatchNotice.dataset.recordId;
    }
  }

  async function handleLoadFromTeacherDropdown() {
    const id = el.teacherSavedDropdown.value;
    if (!id) {
      showSyncBanner('warning', 'Select a Class First', 'Choose a saved Session / Exam / Class from the dropdown to edit.', null);
      return;
    }
    await openRecordForEditing(id, 'teacher');
  }

  async function handleLoadMatchedRecord() {
    const id = el.existingMatchNotice.dataset.recordId;
    if (id) {
      await openRecordForEditing(id, 'teacher');
    }
  }

  async function openRecordForEditing(recordId, contextRole) {
    const localMatch = state.records.find((r) => r.id === recordId);
    if (localMatch) {
      state.currentExam = structuredCloneFallback(localMatch);
      if (!state.currentExam.entryMode) {
        state.currentExam.entryMode = isGradeOnlyClass(state.currentExam.className) ? 'grades' : 'marks';
      }
      normalizeGradeOnlyExam(state.currentExam);
      state.editingContext = contextRole;
      syncTeacherControlsToExam(state.currentExam);
      openMarksStep();
      return;
    }

    const remoteMatch = state.remoteRecords.find((r) => r.id === recordId);
    if (!remoteMatch) return;

    showSyncBanner('info', 'Loading saved class data...', `${remoteMatch.examType} | ${remoteMatch.className}`, null);
    try {
      const res = await callBackend('loadMarks', {
        session: remoteMatch.session,
        examType: remoteMatch.examType,
        className: remoteMatch.className,
        section: remoteMatch.section || ''
      });

      if (!res || !res.ok || !res.found || !res.record) {
        throw new Error((res && res.error) || 'Could not load class data.');
      }

      const loaded = res.record;
      loaded.id = buildRecordId(loaded.session, loaded.examType, loaded.className, loaded.section);
      loaded.entryMode = loaded.entryMode || (isGradeOnlyClass(loaded.className) ? 'grades' : 'marks');
      normalizeGradeOnlyExam(loaded);
      loaded.students = (loaded.students || []).map((s) => ({
        uid: generateUid(),
        rollNo: s.rollNo,
        name: s.name,
        marks: s.marks || {},
        grades: s.grades || {},
        absent: s.absent || {},
        obtained: s.obtained || 0,
        totalMax: s.totalMax || 0,
        percentage: s.percentage || 0,
        grade: s.grade || '-',
        position: 0,
        positionLabel: s.positionLabel || '-'
      }));
      loaded.savedAt = new Date().toISOString();

      upsertSavedRecord(structuredCloneFallback(loaded));
      state.currentExam = loaded;
      state.editingContext = contextRole;
      el.syncToast.classList.add('hidden');
      syncTeacherControlsToExam(state.currentExam);
      openMarksStep();
    } catch (err) {
      showSyncBanner('error', 'Failed to Load Data', err.message || String(err), null);
    }
  }

  function syncTeacherControlsToExam(exam) {
    if (state.catalog.sessions.includes(exam.session)) el.sessionSelect.value = exam.session;
    if (state.catalog.examTypes.includes(exam.examType)) el.examSelect.value = exam.examType;
    if (state.catalog.classes.includes(exam.className)) el.classSelect.value = exam.className;
    el.sectionSelect.value = exam.section || '';
    el.studentCountInput.value = String(exam.students.length || 1);
    state.lastTeacherClass = exam.className;
    state.selectedTeacherSubjects = new Set(exam.subjects.map((s) => s.name));
    if (exam.entryMode === 'grades') {
      exam.subjects.forEach((s) => {
        state.selectedTeacherComponents[s.name] = Array.isArray(s.components) && s.components.length
          ? [...s.components]
          : ['Oral', 'Written'];
      });
    }
    updateTeacherExamMaxDisplay();
    updateTargetPreview();
  }

  function showSetupError(msg) {
    el.setupError.textContent = msg;
    el.setupError.classList.remove('hidden');
  }

  async function handleSetupSubmit(e) {
    e.preventDefault();
    el.setupError.classList.add('hidden');

    const session = el.sessionSelect.value;
    const examType = el.examSelect.value;
    const className = el.classSelect.value;
    const section = el.sectionSelect.value;
    const studentCount = Number(el.studentCountInput.value);
    const gradeOnly = isGradeOnlyClass(className);
    const entryMode = gradeOnly ? 'grades' : 'marks';

    if (!session) return showSetupError('Please select an Academic Session.');
    if (!examType) return showSetupError('Please select an Exam Type.');
    if (!className) return showSetupError('Please select a Class.');
    if (!Number.isInteger(studentCount) || studentCount < 1 || studentCount > 300) {
      return showSetupError('Number of Students must be a whole number between 1 and 300.');
    }

    const chosenSubjects = getVisibleSubjectsForClass(className)
      .filter((s) => state.selectedTeacherSubjects.has(s.name))
      .map((s) => {
        if (gradeOnly) {
          const comps = getSelectedComponentsForSubject(s.name);
          return { name: s.name, maxMarks: 0, components: comps };
        }
        return { name: s.name, maxMarks: getSubjectMaxForExam(s, examType) };
      });

    if (chosenSubjects.length === 0) {
      return showSetupError('Please select at least one subject for this class.');
    }
    if (gradeOnly) {
      const emptyComp = chosenSubjects.find((s) => !s.components || s.components.length === 0);
      if (emptyComp) {
        return showSetupError(`Please select Oral and/or Written for ${emptyComp.name}.`);
      }
    }

    const recordId = buildRecordId(session, examType, className, section);
    const localMatch = state.records.find((r) => r.id === recordId);
    const remoteMatch = state.remoteRecords.find((r) => r.id === recordId);

    if (!localMatch && remoteMatch) {
      await openRecordForEditing(recordId, 'teacher');
      return;
    }

    let students = [];
    if (state.currentExam && state.currentExam.id === recordId) {
      students = preserveStudentRows(state.currentExam.students, studentCount, chosenSubjects);
    } else if (localMatch) {
      const targetLen = Math.max(studentCount, localMatch.students.length);
      students = preserveStudentRows(localMatch.students, targetLen, chosenSubjects);
    } else {
      students = preserveStudentRows([], studentCount, chosenSubjects);
    }

    state.currentExam = {
      id: recordId,
      session,
      examType,
      className,
      section,
      entryMode,
      defaultMaxMarks: gradeOnly ? 0 : getExamDefaultMax(examType),
      subjects: chosenSubjects,
      students,
      savedAt: localMatch ? localMatch.savedAt : null,
      syncInfo: localMatch ? localMatch.syncInfo : null
    };
    state.editingContext = 'teacher';
    openMarksStep();
  }

  function preserveStudentRows(sourceStudents, targetCount, subjects) {
    const result = [];
    const gradeCols = getGradeOnlyColumns(subjects);
    for (let i = 0; i < targetCount; i++) {
      const prev = sourceStudents[i];
      const marks = {};
      const grades = {};
      const absent = {};
      subjects.forEach((sub) => {
        marks[sub.name] = prev && prev.marks && prev.marks[sub.name] !== undefined ? prev.marks[sub.name] : '';
        absent[sub.name] = Boolean(prev && prev.absent && prev.absent[sub.name]);
      });
      gradeCols.forEach((gc) => {
        grades[gc.key] = prev && prev.grades && prev.grades[gc.key] !== undefined
          ? prev.grades[gc.key]
          : (prev && prev.grades && prev.grades[gc.subjectName] !== undefined ? prev.grades[gc.subjectName] : '');
        absent[gc.key] = Boolean(prev && prev.absent && (prev.absent[gc.key] || prev.absent[gc.subjectName]));
      });
      result.push({
        uid: prev && prev.uid ? prev.uid : generateUid(),
        rollNo: prev ? prev.rollNo : String(i + 1),
        name: prev ? prev.name : '',
        marks,
        grades,
        absent,
        obtained: 0,
        totalMax: 0,
        percentage: 0,
        grade: '-',
        position: 0,
        positionLabel: '-'
      });
    }
    return result;
  }

  function loadSampleClass() {
    const selectedClass = el.classSelect.value || 'Class 10';
    const examType = el.examSelect.value || 'Mid-Term';
    const session = el.sessionSelect.value || '2026-2027';
    const section = el.sectionSelect.value || 'A';
    const gradeOnly = isGradeOnlyClass(selectedClass);
    const subjects = getVisibleSubjectsForClass(selectedClass).map((s) => ({
      name: s.name,
      maxMarks: gradeOnly ? 0 : getSubjectMaxForExam(s, examType),
      ...(gradeOnly ? { components: getSelectedComponentsForSubject(s.name).length ? getSelectedComponentsForSubject(s.name) : ['Oral', 'Written'] } : {})
    }));

    const sampleNames = [
      { rollNo: '101', name: 'Aarav Sharma', basePct: 0.94, gradeSeq: ['A1', 'A1', 'A2', 'A1'] },
      { rollNo: '102', name: 'Ananya Verma', basePct: 0.82, gradeSeq: ['A2', 'A2', 'B1', 'A2'] },
      { rollNo: '103', name: 'Rohan Gupta', basePct: 0.94, gradeSeq: ['A1', 'A2', 'A1', 'A2'] },
      { rollNo: '104', name: 'Priya Singh', basePct: 0.56, gradeSeq: ['B1', 'B2', 'B1', 'C1'] },
      { rollNo: '105', name: 'Kabir Patel', basePct: 0.28, gradeSeq: ['C2', 'D', 'C2', 'C1'] }
    ];

    const gradeCols = getGradeOnlyColumns(subjects);
    const students = sampleNames.map((s) => {
      const marks = {};
      const grades = {};
      if (gradeOnly) {
        gradeCols.forEach((gc, idx) => {
          grades[gc.key] = s.gradeSeq[idx % s.gradeSeq.length];
        });
      } else {
        subjects.forEach((sub) => {
          marks[sub.name] = Math.round(sub.maxMarks * s.basePct);
        });
      }
      return {
        uid: generateUid(),
        rollNo: s.rollNo,
        name: s.name,
        marks,
        grades,
        absent: {},
        obtained: 0,
        totalMax: 0,
        percentage: 0,
        grade: '-',
        position: 0,
        positionLabel: '-'
      };
    });

    state.currentExam = {
      id: buildRecordId(session, examType, selectedClass, section),
      session,
      examType,
      className: selectedClass,
      section,
      entryMode: gradeOnly ? 'grades' : 'marks',
      defaultMaxMarks: gradeOnly ? 0 : getExamDefaultMax(examType),
      subjects,
      students,
      savedAt: null,
      syncInfo: null
    };
    state.editingContext = 'teacher';
    openMarksStep();
  }

  // -------------------------
  // Shared Entry Table, Calculations & Sync
  // -------------------------
  function openMarksStep() {
    switchView('marks');
    el.marksValidationError.classList.add('hidden');
    state.sortBy = 'roll';
    state.studentFilterQuery = '';
    el.studentSearchInput.value = '';
    el.toggleSortBtn.textContent = 'Sort: Roll No.';

    const exam = state.currentExam;
    const isGradeOnly = exam.entryMode === 'grades';
    const secLabel = exam.section ? ` (Section ${exam.section})` : '';
    const title = `${exam.examType} — ${exam.className}${secLabel}`;
    const totalMax = exam.subjects.reduce((sum, s) => sum + Number(s.maxMarks || 0), 0);

    el.marksModeBadge.textContent = state.editingContext === 'admin'
      ? (isGradeOnly ? 'Admin Edit • Grades Only' : 'Admin Edit • Marks')
      : (isGradeOnly ? 'Step 2 of 2 • Grades Only (No Marks)' : 'Step 2 of 2 • Marks & A1–D Grading');
    el.marksModeBadge.classList.toggle('badge-admin', state.editingContext === 'admin');
    el.backFromMarksBtn.textContent = state.editingContext === 'admin'
      ? '← Back to Admin Dashboard'
      : '← Back to Setup';

    el.toggleSortBtn.classList.toggle('hidden', isGradeOnly);
    el.tableTipText.innerHTML = isGradeOnly
      ? 'Tip: Pick a grade for each subject (or <code>AB</code> for Absent). Press <kbd>Enter</kbd> to move down.'
      : 'Tip: Press <kbd>Enter</kbd> or <kbd>&darr;</kbd> to move down to the next student, or click <code>AB</code> for Absent.';

    el.marksHeaderTitle.textContent = title;
    el.marksHeaderMeta.textContent = isGradeOnly
      ? `Session: ${exam.session} | Subjects: ${exam.subjects.length} | Assessment: Grades Only (No Marks)`
      : `Session: ${exam.session} | Subjects: ${exam.subjects.length} | Total Max Marks: ${totalMax}`;
    el.printTitle.textContent = `${title} — Result Sheet`;
    el.printSubtitle.textContent = isGradeOnly
      ? `Session: ${exam.session} | Assessment: Grades Only`
      : `Session: ${exam.session} | Total Maximum Marks: ${totalMax}`;

    updateLastSavedLabel();
    recalculateAll();
    renderMarksTable();
    updateKpiCards();
  }

  function updateLastSavedLabel() {
    const exam = state.currentExam;
    if (!exam) return;
    const isAdminEdit = state.isAdminAuthenticated && state.editingContext === 'admin';

    if (exam.syncInfo && exam.syncInfo.sheetUrl) {
      if (isAdminEdit) {
        el.lastSavedLabel.innerHTML =
          `Synced to Google Sheets (<a href="${escapeAttr(exam.syncInfo.sheetUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(exam.syncInfo.sheetName)}</a>)`;
      } else {
        const ts = exam.syncInfo.syncedAt || exam.savedAt;
        el.lastSavedLabel.textContent = ts
          ? `Data saved & synced (${formatDateTime(ts)})`
          : 'Data saved & synced';
      }
    } else if (exam.savedAt) {
      el.lastSavedLabel.textContent = `Last saved locally: ${formatDateTime(exam.savedAt)}`;
    } else {
      el.lastSavedLabel.textContent = 'Not saved yet';
    }
  }

  function recalculateAll() {
    const exam = state.currentExam;
    if (!exam) return;

    if (exam.entryMode === 'grades') {
      exam.students.forEach((student) => {
        student.obtained = 0;
        student.totalMax = 0;
        student.percentage = 0;
        student.grade = computeOverallGradeFromSubjects(student, exam.subjects);
        student.position = 0;
        student.positionLabel = '-';
      });
      return;
    }

    const totalMax = exam.subjects.reduce((sum, s) => sum + Number(s.maxMarks), 0);
    const grading = state.catalog.grading || DEFAULT_GRADING;

    exam.students.forEach((student) => {
      let obtained = 0;
      let failedAnySubject = false;

      exam.subjects.forEach((sub) => {
        const isAbsent = Boolean(student.absent && student.absent[sub.name]);
        const raw = student.marks[sub.name];
        const numeric = (isAbsent || raw === '' || raw === null || raw === undefined) ? 0 : Number(raw);
        const safeMark = Number.isFinite(numeric) ? numeric : 0;
        obtained += safeMark;

        if (grading.requireSubjectPass) {
          const subPct = sub.maxMarks > 0 ? (safeMark / sub.maxMarks) * 100 : 0;
          if (isAbsent || subPct < grading.passThreshold) {
            failedAnySubject = true;
          }
        }
      });

      const percentage = totalMax > 0 ? Number(((obtained / totalMax) * 100).toFixed(2)) : 0;
      student.obtained = Number(obtained.toFixed(2));
      student.totalMax = totalMax;
      student.percentage = percentage;
      student.grade = computeGrade(percentage, failedAnySubject, grading);
    });

    const ranked = [...exam.students].sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      return b.obtained - a.obtained;
    });

    ranked.forEach((student, idx) => {
      if (idx === 0) {
        student.position = 1;
      } else {
        const prev = ranked[idx - 1];
        const tied = student.obtained === prev.obtained && student.percentage === prev.percentage;
        student.position = tied ? prev.position : idx + 1;
      }
      student.positionLabel = formatOrdinal(student.position);
    });
  }

  function computeOverallGradeFromSubjects(student, subjects) {
    const options = state.catalog.gradeOnlyOptions && state.catalog.gradeOnlyOptions.length
      ? state.catalog.gradeOnlyOptions
      : DEFAULT_GRADE_ONLY_OPTIONS;
    const totalLevels = options.length;
    const gradeCols = getGradeOnlyColumns(subjects);
    let totalPts = 0;
    let count = 0;

    gradeCols.forEach((gc) => {
      if (student.absent && (student.absent[gc.key] || (gc.component === 'Grade' && student.absent[gc.subjectName]))) {
        return;
      }
      const g = student.grades
        ? (student.grades[gc.key] || (gc.component === 'Grade' ? student.grades[gc.subjectName] : ''))
        : '';
      const idx = options.indexOf(g);
      if (idx >= 0) {
        totalPts += (totalLevels - idx);
        count++;
      }
    });
    if (count === 0) return '-';
    const avgPts = Math.round(totalPts / count);
    const outIdx = Math.max(0, Math.min(totalLevels - 1, totalLevels - avgPts));
    return options[outIdx] || '-';
  }

  function computeGrade(percentage, failedAnySubject, grading) {
    if (failedAnySubject) return 'No Grade';
    const sorted = [...grading.thresholds].sort((a, b) => b.min - a.min);
    for (const rule of sorted) {
      if (percentage >= rule.min) return rule.grade;
    }
    return 'No Grade';
  }

  function renderMarksTable() {
    const exam = state.currentExam;
    if (!exam) return;
    const isGradeOnly = exam.entryMode === 'grades';
    const gradeOptions = state.catalog.gradeOnlyOptions || DEFAULT_GRADE_ONLY_OPTIONS;
    const gradeCols = isGradeOnly ? getGradeOnlyColumns(exam.subjects) : [];

    const thead = el.marksTableHead;
    thead.innerHTML = '';

    const headerRow = document.createElement('tr');
    [
      { text: '#', cls: 'col-idx' },
      { text: 'Roll No.', cls: 'col-roll' },
      { text: 'Student Name', cls: 'col-name' }
    ].forEach((col) => {
      const th = document.createElement('th');
      th.textContent = col.text;
      if (col.cls) th.className = col.cls;
      if (isGradeOnly) th.rowSpan = 2;
      headerRow.appendChild(th);
    });

    exam.subjects.forEach((sub) => {
      const th = document.createElement('th');
      th.textContent = sub.name;
      if (isGradeOnly) {
        const comps = Array.isArray(sub.components) && sub.components.length ? sub.components : ['Oral', 'Written'];
        th.colSpan = comps.length;
      }
      headerRow.appendChild(th);
    });

    const trailingHeaders = isGradeOnly
      ? ['Overall Grade', '']
      : ['Obtained', 'Total Max', 'Percentage', 'Grade', 'Position', ''];

    trailingHeaders.forEach((label, idx, arr) => {
      const th = document.createElement('th');
      th.textContent = label;
      if (isGradeOnly) th.rowSpan = 2;
      if (idx === arr.length - 1) th.className = 'col-action no-print';
      headerRow.appendChild(th);
    });

    const maxRow = document.createElement('tr');
    maxRow.className = 'max-subrow';

    if (isGradeOnly) {
      gradeCols.forEach((gc) => {
        const th = document.createElement('th');
        th.textContent = gc.component;
        maxRow.appendChild(th);
      });
    } else {
      const maxLead = document.createElement('th');
      maxLead.colSpan = 3;
      maxLead.textContent = 'Maximum Marks';
      maxLead.style.textAlign = 'right';
      maxRow.appendChild(maxLead);

      let totalMax = 0;
      exam.subjects.forEach((sub) => {
        totalMax += Number(sub.maxMarks || 0);
        const th = document.createElement('th');
        th.textContent = `Max: ${sub.maxMarks}`;
        maxRow.appendChild(th);
      });

      [totalMax, totalMax, '100%', 'A1–D', 'Rank', ''].forEach((val, idx, arr) => {
        const th = document.createElement('th');
        th.textContent = val;
        if (idx === arr.length - 1) th.className = 'col-action no-print';
        maxRow.appendChild(th);
      });
    }

    thead.append(headerRow, maxRow);

    const tbody = el.marksTableBody;
    tbody.innerHTML = '';

    getSortedStudents().forEach((student, visualIndex) => {
      const tr = document.createElement('tr');
      tr.dataset.uid = student.uid;

      const tdIndex = document.createElement('td');
      tdIndex.className = 'col-idx';
      tdIndex.textContent = String(visualIndex + 1);
      tr.appendChild(tdIndex);

      const tdRoll = document.createElement('td');
      tdRoll.className = 'col-roll';
      const rollInput = document.createElement('input');
      rollInput.type = 'text';
      rollInput.className = 'cell-input roll-input';
      rollInput.value = student.rollNo;
      rollInput.placeholder = String(visualIndex + 1);
      rollInput.addEventListener('focus', () => rollInput.select());
      rollInput.addEventListener('input', () => { student.rollNo = rollInput.value; });
      rollInput.addEventListener('keydown', (e) => handleVerticalNav(e, '.roll-input'));
      tdRoll.appendChild(rollInput);
      tr.appendChild(tdRoll);

      const tdName = document.createElement('td');
      tdName.className = 'col-name';
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'cell-input name-input';
      nameInput.value = student.name;
      nameInput.placeholder = `Student ${visualIndex + 1}`;
      nameInput.addEventListener('input', () => { student.name = nameInput.value; });
      nameInput.addEventListener('keydown', (e) => handleVerticalNav(e, '.name-input'));
      tdName.appendChild(nameInput);
      tr.appendChild(tdName);

      if (isGradeOnly) {
        gradeCols.forEach((gc, colIdx) => {
          const tdSub = document.createElement('td');
          const isAbsent = Boolean(student.absent && (student.absent[gc.key] || (gc.component === 'Grade' && student.absent[gc.subjectName])));

          const select = document.createElement('select');
          select.className = 'cell-input grade-select';
          select.dataset.colIdx = String(colIdx);

          const blankOpt = document.createElement('option');
          blankOpt.value = '';
          blankOpt.textContent = '--';
          select.appendChild(blankOpt);

          gradeOptions.forEach((g) => {
            const opt = document.createElement('option');
            opt.value = g;
            opt.textContent = g;
            select.appendChild(opt);
          });

          const abOpt = document.createElement('option');
          abOpt.value = 'AB';
          abOpt.textContent = 'AB (Absent)';
          select.appendChild(abOpt);

          const existingGrade = student.grades
            ? (student.grades[gc.key] || (gc.component === 'Grade' ? student.grades[gc.subjectName] : ''))
            : '';
          const currentVal = isAbsent ? 'AB' : (existingGrade || '');
          select.value = currentVal;
          applyGradeSelectTint(select, currentVal);

          select.addEventListener('change', () => {
            const val = select.value;
            if (!student.grades) student.grades = {};
            if (!student.absent) student.absent = {};
            if (val === 'AB') {
              student.absent[gc.key] = true;
              student.grades[gc.key] = '';
            } else {
              student.absent[gc.key] = false;
              student.grades[gc.key] = val;
            }
            applyGradeSelectTint(select, val);
            recalculateAll();
            updateCalculatedCellsInPlace();
            updateKpiCards();
          });

          select.addEventListener('keydown', (e) => handleVerticalNav(e, `.grade-select[data-col-idx="${colIdx}"]`));
          tdSub.appendChild(select);
          tr.appendChild(tdSub);
        });
      } else {
        exam.subjects.forEach((sub, subIdx) => {
          const tdSub = document.createElement('td');
          const isAbsent = Boolean(student.absent && student.absent[sub.name]);

          const wrap = document.createElement('div');
          wrap.className = 'mark-cell-wrap';

          const input = document.createElement('input');
          input.type = 'number';
          input.step = 'any';
          input.min = '0';
          input.max = String(sub.maxMarks);
          input.className = 'cell-input mark-input';
          input.dataset.subIdx = String(subIdx);
          input.placeholder = isAbsent ? 'AB' : '0';
          input.disabled = isAbsent;
          if (!isAbsent && student.marks[sub.name] !== '' && student.marks[sub.name] !== undefined) {
            input.value = student.marks[sub.name];
          }
          input.addEventListener('focus', () => input.select());

          const abBtn = document.createElement('button');
          abBtn.type = 'button';
          abBtn.className = `ab-toggle${isAbsent ? ' active' : ''}`;
          abBtn.textContent = 'AB';
          abBtn.title = 'Toggle Absent';
          abBtn.tabIndex = -1;

          input.addEventListener('input', () => {
            const valStr = input.value.trim();
            if (valStr === '') {
              student.marks[sub.name] = '';
              input.classList.remove('invalid');
            } else {
              const num = Number(valStr);
              student.marks[sub.name] = num;
              input.classList.toggle('invalid', !Number.isFinite(num) || num < 0 || num > sub.maxMarks);
            }
            recalculateAll();
            updateCalculatedCellsInPlace();
            updateKpiCards();
          });

          input.addEventListener('keydown', (e) => handleVerticalNav(e, `.mark-input[data-sub-idx="${subIdx}"]`));

          abBtn.addEventListener('click', () => {
            const nextAbsent = !Boolean(student.absent[sub.name]);
            student.absent[sub.name] = nextAbsent;
            abBtn.classList.toggle('active', nextAbsent);
            input.disabled = nextAbsent;
            if (nextAbsent) {
              student.marks[sub.name] = '';
              input.value = '';
              input.placeholder = 'AB';
              input.classList.remove('invalid');
            } else {
              input.placeholder = '0';
            }
            recalculateAll();
            updateCalculatedCellsInPlace();
            updateKpiCards();
          });

          wrap.append(input, abBtn);
          tdSub.appendChild(wrap);
          tr.appendChild(tdSub);
        });
      }

      if (isGradeOnly) {
        const tdGrade = document.createElement('td');
        tdGrade.className = 'cell-grade';
        tr.appendChild(tdGrade);
      } else {
        const tdObtained = document.createElement('td');
        tdObtained.className = 'calc-cell cell-obtained';
        const tdMax = document.createElement('td');
        tdMax.className = 'calc-cell cell-max';
        const tdPct = document.createElement('td');
        tdPct.className = 'calc-cell cell-pct';
        const tdGrade = document.createElement('td');
        tdGrade.className = 'cell-grade';
        const tdPos = document.createElement('td');
        tdPos.className = 'cell-pos';
        tr.append(tdObtained, tdMax, tdPct, tdGrade, tdPos);
      }

      const tdAction = document.createElement('td');
      tdAction.className = 'col-action no-print';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-remove';
      delBtn.innerHTML = '&times;';
      delBtn.title = 'Remove student row';
      delBtn.addEventListener('click', () => {
        if (exam.students.length <= 1) return;
        exam.students = exam.students.filter((s) => s.uid !== student.uid);
        recalculateAll();
        renderMarksTable();
        updateKpiCards();
      });
      tdAction.appendChild(delBtn);

      tr.appendChild(tdAction);
      tbody.appendChild(tr);
    });

    el.bottomRowCountLabel.textContent = `${exam.students.length} student${exam.students.length === 1 ? '' : 's'} in sheet`;
    updateCalculatedCellsInPlace();
    applyStudentRowFilter();
  }

  function applyGradeSelectTint(selectEl, val) {
    selectEl.classList.remove('grade-sel-high', 'grade-sel-mid', 'grade-sel-low');
    if (val === 'A1' || val === 'A2' || val === 'A+' || val === 'A') {
      selectEl.classList.add('grade-sel-high');
    } else if (val === 'B1' || val === 'B2' || val === 'B+' || val === 'B') {
      selectEl.classList.add('grade-sel-mid');
    } else if (val === 'C1' || val === 'C2' || val === 'C' || val === 'D' || val === 'AB') {
      selectEl.classList.add('grade-sel-low');
    }
  }

  function applyStudentRowFilter() {
    if (!state.currentExam) return;
    const q = state.studentFilterQuery;
    const byUid = new Map(state.currentExam.students.map((s) => [s.uid, s]));

    el.marksTableBody.querySelectorAll('tr').forEach((tr) => {
      if (!q) {
        tr.classList.remove('hidden');
        return;
      }
      const st = byUid.get(tr.dataset.uid);
      const hay = st ? `${st.rollNo} ${st.name}`.toLowerCase() : '';
      tr.classList.toggle('hidden', !hay.includes(q));
    });
  }

  function updateCalculatedCellsInPlace() {
    const exam = state.currentExam;
    if (!exam) return;
    const isGradeOnly = exam.entryMode === 'grades';
    const byUid = new Map(exam.students.map((s) => [s.uid, s]));

    el.marksTableBody.querySelectorAll('tr').forEach((tr) => {
      const student = byUid.get(tr.dataset.uid);
      if (!student) return;

      if (!isGradeOnly) {
        tr.querySelector('.cell-obtained').textContent = formatNumber(student.obtained);
        tr.querySelector('.cell-max').textContent = formatNumber(student.totalMax);
        tr.querySelector('.cell-pct').textContent = `${student.percentage.toFixed(2)}%`;
        tr.querySelector('.cell-pos').innerHTML =
          `<span class="pos-badge ${positionClass(student.position)}">${escapeHtml(student.positionLabel)}</span>`;
      }

      tr.querySelector('.cell-grade').innerHTML =
        `<span class="grade-badge ${gradeClass(student.grade)}">${escapeHtml(student.grade)}</span>`;
    });
  }

  function updateKpiCards() {
    const exam = state.currentExam;
    if (!exam) return;

    if (exam.entryMode === 'grades') {
      const total = exam.students.length;
      const graded = exam.students.filter((s) => s.grade && s.grade !== '-').length;
      const topGrades = exam.students.filter((s) => s.grade === 'A1' || s.grade === 'A2' || s.grade === 'A+' || s.grade === 'A').length;

      el.kpiLabel1.textContent = 'Students';
      el.kpiLabel2.textContent = 'Assessment Mode';
      el.kpiLabel3.textContent = 'Students Graded';
      el.kpiLabel4.textContent = 'A1 / A2 Overall';

      el.kpiStudents.textContent = String(total);
      el.kpiAverage.textContent = 'Grades Only';
      el.kpiHighest.textContent = `${graded} / ${total}`;
      el.kpiPassFail.textContent = String(topGrades);
      return;
    }

    const summary = computeSummary(exam.students);
    el.kpiLabel1.textContent = 'Students';
    el.kpiLabel2.textContent = 'Class Average';
    el.kpiLabel3.textContent = 'Highest Percentage';
    el.kpiLabel4.textContent = 'Graded (D+) / Below D';

    el.kpiStudents.textContent = String(exam.students.length);
    el.kpiAverage.textContent = `${summary.averagePercentage.toFixed(2)}%`;
    el.kpiHighest.textContent = `${summary.highestPercentage.toFixed(2)}%`;
    el.kpiPassFail.textContent = `${summary.passCount} / ${summary.failCount}`;
  }

  function computeSummary(students, entryMode) {
    if (!students || !students.length) {
      return { studentCount: 0, averagePercentage: 0, highestPercentage: 0, passCount: 0, failCount: 0 };
    }
    if (entryMode === 'grades') {
      const graded = students.filter((s) => s.grade && s.grade !== '-').length;
      return {
        studentCount: students.length,
        averagePercentage: 0,
        highestPercentage: 0,
        passCount: graded,
        failCount: students.length - graded
      };
    }

    let sumPct = 0;
    let highest = 0;
    let passCount = 0;

    students.forEach((s) => {
      const pct = Number(s.percentage) || 0;
      sumPct += pct;
      if (pct > highest) highest = pct;
      if (s.grade && s.grade !== 'No Grade' && s.grade !== 'F' && s.grade !== '-') passCount++;
    });

    return {
      studentCount: students.length,
      averagePercentage: Number((sumPct / students.length).toFixed(2)),
      highestPercentage: Number(highest.toFixed(2)),
      passCount,
      failCount: students.length - passCount
    };
  }

  function handleVerticalNav(e, selector) {
    if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (e.target.tagName === 'SELECT' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      return; // Let native select arrow keys pick options; Enter moves down!
    }
    e.preventDefault();
    const inputs = Array.from(el.marksTableBody.querySelectorAll(selector)).filter((n) => !n.disabled);
    const idx = inputs.indexOf(e.target);
    const delta = e.key === 'ArrowUp' ? -1 : 1;
    if (idx >= 0 && idx + delta >= 0 && idx + delta < inputs.length) {
      inputs[idx + delta].focus();
      if (typeof inputs[idx + delta].select === 'function') {
        inputs[idx + delta].select();
      }
    }
  }

  function addStudentRows(countToAdd) {
    const exam = state.currentExam;
    if (!exam) return;

    const gradeCols = exam.entryMode === 'grades' ? getGradeOnlyColumns(exam.subjects) : [];
    for (let i = 0; i < countToAdd; i++) {
      const nextNum = exam.students.length + 1;
      const marks = {};
      const grades = {};
      const absent = {};
      exam.subjects.forEach((s) => {
        marks[s.name] = '';
        absent[s.name] = false;
      });
      gradeCols.forEach((gc) => {
        grades[gc.key] = '';
        absent[gc.key] = false;
      });

      exam.students.push({
        uid: generateUid(),
        rollNo: String(nextNum),
        name: '',
        marks,
        grades,
        absent,
        obtained: 0,
        totalMax: exam.entryMode === 'grades' ? 0 : exam.subjects.reduce((sum, s) => sum + Number(s.maxMarks), 0),
        percentage: 0,
        grade: '-',
        position: nextNum,
        positionLabel: exam.entryMode === 'grades' ? '-' : formatOrdinal(nextNum)
      });
    }

    recalculateAll();
    renderMarksTable();
    updateKpiCards();
  }

  function getSortedStudents() {
    const students = state.currentExam.students;
    if (state.sortBy === 'position' && state.currentExam.entryMode !== 'grades') {
      return [...students].sort((a, b) => a.position - b.position);
    }
    return students;
  }

  function toggleSortOrder() {
    if (!state.currentExam || state.currentExam.entryMode === 'grades') return;
    state.sortBy = state.sortBy === 'roll' ? 'position' : 'roll';
    el.toggleSortBtn.textContent = state.sortBy === 'roll' ? 'Sort: Roll No.' : 'Sort: Position';
    renderMarksTable();
  }

  function validateMarksBeforeSave() {
    const exam = state.currentExam;
    el.marksValidationError.classList.add('hidden');
    if (exam.entryMode === 'grades') return true;

    let firstInvalid = null;
    const byUid = new Map(exam.students.map((s) => [s.uid, s]));

    for (const tr of el.marksTableBody.querySelectorAll('tr')) {
      const student = byUid.get(tr.dataset.uid);
      if (!student) continue;

      for (const input of tr.querySelectorAll('.mark-input')) {
        const sub = exam.subjects[Number(input.dataset.subIdx)];
        if (!sub || input.disabled) continue;

        const valStr = input.value.trim();
        if (valStr === '') continue;
        const num = Number(valStr);
        if (!Number.isFinite(num) || num < 0 || num > sub.maxMarks) {
          input.classList.add('invalid');
          if (!firstInvalid) firstInvalid = { input, sub, studentName: student.name || `Roll ${student.rollNo}` };
        }
      }
    }

    if (firstInvalid) {
      el.marksValidationError.textContent =
        `Invalid marks for ${firstInvalid.studentName} in ${firstInvalid.sub.name}. Value must be between 0 and ${firstInvalid.sub.maxMarks}.`;
      el.marksValidationError.classList.remove('hidden');
      firstInvalid.input.focus();
      return false;
    }

    return true;
  }

  function handleSaveAndSync() {
    if (!state.currentExam || !validateMarksBeforeSave()) return;

    recalculateAll();
    updateCalculatedCellsInPlace();
    updateKpiCards();

    const exam = state.currentExam;
    const nowIso = new Date().toISOString();
    exam.savedAt = nowIso;

    const normalizedStudents = exam.students.map((s, idx) => ({
      uid: s.uid,
      rollNo: (s.rollNo || String(idx + 1)).trim(),
      name: (s.name || `Student ${idx + 1}`).trim(),
      marks: { ...(s.marks || {}) },
      grades: { ...(s.grades || {}) },
      absent: { ...(s.absent || {}) },
      obtained: s.obtained,
      totalMax: s.totalMax,
      percentage: s.percentage,
      grade: s.grade,
      position: s.position,
      positionLabel: s.positionLabel
    }));

    const summary = computeSummary(normalizedStudents, exam.entryMode);
    const recordSnapshot = {
      id: exam.id,
      session: exam.session,
      examType: exam.examType,
      className: exam.className,
      section: exam.section,
      entryMode: exam.entryMode || 'marks',
      defaultMaxMarks: exam.defaultMaxMarks,
      subjects: exam.subjects.map((s) => ({ ...s })),
      students: normalizedStudents,
      summary,
      savedAt: nowIso,
      syncInfo: exam.syncInfo || null
    };

    upsertSavedRecord(recordSnapshot);
    renderTeacherSavedDropdown();
    updateLastSavedLabel();

    const payload = {
      session: exam.session,
      examType: exam.examType,
      className: exam.className,
      section: exam.section,
      entryMode: exam.entryMode || 'marks',
      defaultMaxMarks: exam.defaultMaxMarks,
      subjects: exam.subjects,
      students: normalizedStudents,
      summary,
      savedAt: nowIso
    };

    syncInBackground(payload, recordSnapshot.id);
  }

  function upsertSavedRecord(record) {
    const idx = state.records.findIndex((r) => r.id === record.id);
    if (idx >= 0) {
      state.records[idx] = record;
    } else {
      state.records.unshift(record);
    }
    saveJson(STORAGE_KEYS.RECORDS, state.records);
  }

  async function syncInBackground(payload, recordId) {
    const hasHost = isHostedInAppsScript();
    const gasUrl = getActiveGasUrl();

    if (!hasHost && !gasUrl) {
      showSyncBanner(
        'warning',
        'Saved Locally (Google Sheets Not Connected)',
        'Data saved in browser. Connect Google Apps Script in Admin Dashboard or index.html.',
        null
      );
      return;
    }

    if (!hasHost && !state.config.autoSync) {
      showSyncBanner('success', 'Saved Locally', 'Auto-sync to Google Sheets is disabled in Admin Settings.', null);
      return;
    }

    showSyncBanner(
      'info',
      'Saving in background...',
      `${payload.examType} | ${payload.className}${payload.section ? ' - ' + payload.section : ''}`,
      null
    );

    try {
      const res = await callBackend('saveMarks', payload);
      if (!res || !res.ok) {
        throw new Error((res && res.error) ? res.error : 'Google Sheets sync failed.');
      }

      const syncInfo = {
        spreadsheetId: res.spreadsheetId,
        spreadsheetName: res.spreadsheetName,
        spreadsheetUrl: res.spreadsheetUrl,
        sheetName: res.sheetName,
        sheetUrl: res.sheetUrl,
        syncedAt: res.savedAt || new Date().toISOString()
      };

      if (state.currentExam && state.currentExam.id === recordId) {
        state.currentExam.syncInfo = syncInfo;
        updateLastSavedLabel();
      }
      const savedIdx = state.records.findIndex((r) => r.id === recordId);
      if (savedIdx >= 0) {
        state.records[savedIdx].syncInfo = syncInfo;
        saveJson(STORAGE_KEYS.RECORDS, state.records);
      }

      updateHeaderStatus('connected');
      renderTeacherSavedDropdown();
      const canOpenSheet = state.isAdminAuthenticated && state.editingContext === 'admin';
      showSyncBanner(
        'success',
        canOpenSheet ? 'Saved to Google Sheets!' : 'Data Saved & Synced!',
        canOpenSheet
          ? `Workbook "${res.spreadsheetName}" → Tab "${res.sheetName}" (${res.savedRows} students).`
          : `Saved and synced for ${res.savedRows} students.`,
        canOpenSheet ? (res.sheetUrl || res.spreadsheetUrl) : null
      );
    } catch (err) {
      updateHeaderStatus('error');
      showSyncBanner(
        'error',
        'Saved Locally — Sync Failed',
        err && err.message ? err.message : String(err),
        null
      );
    }
  }

  function showSyncBanner(variant, title, message, linkUrl) {
    el.syncToast.className = `sync-banner no-print sync-${variant}`;
    el.syncBannerTitle.textContent = title;
    el.syncBannerMessage.textContent = message;
    el.syncBannerIcon.className = variant === 'info' ? 'sync-spinner' : 'sync-spinner static-dot';

    const allowSheetLink = Boolean(linkUrl) && state.isAdminAuthenticated && (state.activeView === 'admin' || state.editingContext === 'admin');
    if (allowSheetLink) {
      el.syncSheetLink.href = linkUrl;
      el.syncSheetLink.classList.remove('hidden');
    } else {
      el.syncSheetLink.removeAttribute('href');
      el.syncSheetLink.classList.add('hidden');
    }
    el.syncToast.classList.remove('hidden');
  }

  // -------------------------
  // Admin Dashboard
  // -------------------------
  function renderAdminDashboard() {
    updateAdminKpis();
    populateAdminFilterSelects();
    renderAdminRecordsTable();
    renderAdminCatalogEditors();
    renderAdminSettingsTab();
  }

  function updateAdminKpis() {
    const combined = getCombinedRecords();
    const syncedCount = combined.filter((r) => r.source === 'both' || r.source === 'remote' || (r.syncInfo && r.syncInfo.sheetUrl)).length;
    const totalStudents = combined.reduce((sum, r) => sum + (r.students ? r.students.length : (r.studentCount || 0)), 0);

    el.adminKpiClasses.textContent = String(combined.length);
    el.adminKpiSynced.textContent = String(syncedCount);
    el.adminKpiStudents.textContent = String(totalStudents);
    el.adminKpiSubjects.textContent = String(state.catalog.subjects.length);
  }

  function populateAdminFilterSelects() {
    const combined = getCombinedRecords();
    const sessions = Array.from(new Set([...state.catalog.sessions, ...combined.map((r) => r.session)]));
    const exams = Array.from(new Set([...state.catalog.examTypes, ...combined.map((r) => r.examType)]));

    const prevSession = el.adminFilterSession.value;
    el.adminFilterSession.innerHTML = '<option value="">All Sessions</option>';
    sessions.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      el.adminFilterSession.appendChild(opt);
    });
    if (prevSession) el.adminFilterSession.value = prevSession;

    const prevExam = el.adminFilterExam.value;
    el.adminFilterExam.innerHTML = '<option value="">All Exam Types</option>';
    exams.forEach((ex) => {
      const opt = document.createElement('option');
      opt.value = ex;
      opt.textContent = ex;
      el.adminFilterExam.appendChild(opt);
    });
    if (prevExam) el.adminFilterExam.value = prevExam;
  }

  function renderAdminRecordsTable() {
    const combined = getCombinedRecords();
    const fSession = el.adminFilterSession.value;
    const fExam = el.adminFilterExam.value;
    const query = el.adminSearchInput.value.trim().toLowerCase();

    const filtered = combined.filter((rec) => {
      if (fSession && rec.session !== fSession) return false;
      if (fExam && rec.examType !== fExam) return false;
      if (query) {
        const hay = [
          rec.session, rec.examType, rec.className, rec.section,
          ...(rec.students ? rec.students.map((s) => `${s.rollNo} ${s.name}`) : [])
        ].join(' ').toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    el.adminRecordsBody.innerHTML = '';

    if (filtered.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      td.className = 'muted';
      td.style.textAlign = 'center';
      td.textContent = 'No entered records match your filters.';
      tr.appendChild(td);
      el.adminRecordsBody.appendChild(tr);
      return;
    }

    filtered.forEach((rec) => {
      const tr = document.createElement('tr');
      const sec = rec.section ? ` (Sec ${rec.section})` : '';
      const count = rec.students ? rec.students.length : (rec.studentCount || 0);
      const isGrades = rec.entryMode === 'grades' || isGradeOnlyClass(rec.className);
      const summaryText = isGrades
        ? 'Grades Only'
        : (rec.summary ? `${Number(rec.summary.averagePercentage).toFixed(2)}% Avg` : 'In Sheet');
      const isSynced = Boolean((rec.syncInfo && rec.syncInfo.sheetUrl) || rec.sheetUrl);
      const sheetUrl = (rec.syncInfo && rec.syncInfo.sheetUrl) || rec.sheetUrl || '';

      tr.innerHTML = `
        <td><strong>${escapeHtml(rec.session)}</strong></td>
        <td>${escapeHtml(rec.examType)}</td>
        <td>${escapeHtml(rec.className + sec)}</td>
        <td>${count}</td>
        <td>${escapeHtml(summaryText)}</td>
        <td>
          <span class="status-chip ${isSynced ? 'status-chip-synced' : 'status-chip-local'}">
            ${isSynced ? 'Synced in Google Sheets' : 'Local Only'}
          </span>
        </td>
        <td><div class="history-item-actions"></div></td>
      `;

      const actionsCell = tr.querySelector('.history-item-actions');

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-primary btn-sm';
      editBtn.textContent = isGrades ? 'View / Edit Grades' : 'View / Edit Marks';
      editBtn.addEventListener('click', () => openRecordForEditing(rec.id, 'admin'));
      actionsCell.appendChild(editBtn);

      if (sheetUrl) {
        const link = document.createElement('a');
        link.href = sheetUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'btn btn-outline btn-sm';
        link.textContent = 'Open Sheet';
        actionsCell.appendChild(link);
      }

      if (state.records.some((r) => r.id === rec.id)) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger-ghost btn-sm';
        delBtn.textContent = 'Delete Local';
        delBtn.addEventListener('click', () => {
          state.records = state.records.filter((r) => r.id !== rec.id);
          saveJson(STORAGE_KEYS.RECORDS, state.records);
          renderTeacherSavedDropdown();
          updateAdminKpis();
          renderAdminRecordsTable();
        });
        actionsCell.appendChild(delBtn);
      }

      el.adminRecordsBody.appendChild(tr);
    });
  }

  // -------------------------
  // Admin Catalog: Class Visibility, Grade-Only Classes & Exam-Wise Max
  // -------------------------
  function updateMasterSheetLink() {
    if (state.masterSheetUrl && state.isAdminAuthenticated) {
      el.adminMasterSheetLink.href = state.masterSheetUrl;
      el.adminMasterSheetLink.classList.remove('hidden');
    } else {
      el.adminMasterSheetLink.classList.add('hidden');
    }
  }

  function persistCatalogLocally() {
    state.catalog.updatedAt = Date.now();
    saveJson(STORAGE_KEYS.CATALOG, state.catalog);
    renderTeacherDropdowns();
    updateTeacherExamMaxDisplay();
    renderTeacherSubjectsGrid();
    updateAdminKpis();
    el.adminCatalogStatus.textContent =
      'Changes saved locally — click "Save & Publish to Master Sheet" to sync to Google Sheets.';
  }

  function renderAdminCatalogEditors() {
    updateMasterSheetLink();
    el.adminDefaultMaxInput.value = state.catalog.defaultMaxMarks;
    el.adminDefaultMaxInput.oninput = () => {
      const v = Number(el.adminDefaultMaxInput.value);
      if (v > 0) {
        state.catalog.defaultMaxMarks = v;
        persistCatalogLocally();
      }
    };

    if (!state.catalog.examTypes.includes(state.editingAdminExam)) {
      state.editingAdminExam = state.catalog.examTypes[0] || 'Mid-Term';
    }
    fillSelectPreserve(el.adminEditingExamSelect, state.catalog.examTypes, state.editingAdminExam);
    el.adminEditingExamSelect.value = state.editingAdminExam;
    el.adminBulkExamMaxInput.value = getExamDefaultMax(state.editingAdminExam);

    renderAdminSubjectsList();
    renderAdminExamsList();
    renderAdminChipsList(el.adminSessionsList, state.catalog.sessions, (idx) => {
      if (state.catalog.sessions.length <= 1) return;
      state.catalog.sessions.splice(idx, 1);
      persistCatalogLocally();
      renderAdminCatalogEditors();
    });
    renderAdminChipsList(el.adminClassesList, state.catalog.classes, (idx) => {
      if (state.catalog.classes.length <= 1) return;
      const removed = state.catalog.classes.splice(idx, 1)[0];
      state.catalog.subjects.forEach((s) => {
        if (Array.isArray(s.classes)) s.classes = s.classes.filter((c) => c !== removed);
      });
      state.catalog.gradeOnlyClasses = (state.catalog.gradeOnlyClasses || []).filter((c) => c !== removed);
      persistCatalogLocally();
      renderAdminCatalogEditors();
    });
    renderGradeOnlyClassesToggle();
    el.adminGradeOnlyOptionsInput.value = (state.catalog.gradeOnlyOptions || DEFAULT_GRADE_ONLY_OPTIONS).join(', ');
    el.adminGradeOnlyOptionsInput.oninput = () => {
      const parsed = el.adminGradeOnlyOptionsInput.value.split(',').map((s) => s.trim()).filter(Boolean);
      if (parsed.length > 0) {
        state.catalog.gradeOnlyOptions = parsed;
        persistCatalogLocally();
      }
    };
    renderGradingEditor();
  }

  function renderGradeOnlyClassesToggle() {
    el.adminGradeOnlyClassesList.innerHTML = '';
    const gradeOnlySet = new Set(state.catalog.gradeOnlyClasses || []);
    state.catalog.classes.forEach((clsName) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `class-pill-toggle${gradeOnlySet.has(clsName) ? ' active' : ''}`;
      btn.textContent = clsName;
      btn.addEventListener('click', () => {
        if (gradeOnlySet.has(clsName)) {
          gradeOnlySet.delete(clsName);
        } else {
          gradeOnlySet.add(clsName);
        }
        state.catalog.gradeOnlyClasses = Array.from(gradeOnlySet);
        persistCatalogLocally();
        renderGradeOnlyClassesToggle();
      });
      el.adminGradeOnlyClassesList.appendChild(btn);
    });
  }

  function renderAdminSubjectsList() {
    el.adminSubjectsList.innerHTML = '';
    const selectedExam = state.editingAdminExam || state.catalog.examTypes[0] || 'Mid-Term';

    state.catalog.subjects.forEach((sub, idx) => {
      const card = document.createElement('div');
      card.className = 'subject-matrix-card';

      const top = document.createElement('div');
      top.className = 'subject-matrix-top';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'subject-matrix-title';

      const nameEl = document.createElement('strong');
      nameEl.textContent = sub.name;

      const scopeBadge = document.createElement('span');
      scopeBadge.className = 'subject-scope-badge';
      if (sub.allClasses !== false) {
        scopeBadge.textContent = 'All Classes';
      } else {
        const count = (sub.classes || []).length;
        scopeBadge.textContent = count ? `${count} class${count > 1 ? 'es' : ''}` : 'No classes selected';
      }
      titleWrap.append(nameEl, scopeBadge);

      const controls = document.createElement('div');
      controls.className = 'subject-item-controls';

      const lbl = document.createElement('span');
      lbl.className = 'subject-max-label';
      lbl.textContent = `${selectedExam} Max:`;

      const maxInput = document.createElement('input');
      maxInput.type = 'number';
      maxInput.min = '1';
      maxInput.max = '1000';
      maxInput.value = getSubjectMaxForExam(sub, selectedExam);
      maxInput.className = 'subject-max-input';
      maxInput.addEventListener('input', () => {
        const val = Number(maxInput.value);
        if (val > 0) {
          setSubjectMaxForExam(sub.name, selectedExam, val);
          persistCatalogLocally();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-remove';
      delBtn.innerHTML = '&times;';
      delBtn.title = `Remove ${sub.name}`;
      delBtn.addEventListener('click', () => {
        if (state.catalog.subjects.length <= 1) return;
        state.catalog.subjects.splice(idx, 1);
        persistCatalogLocally();
        renderAdminSubjectsList();
      });

      controls.append(lbl, maxInput, delBtn);
      top.append(titleWrap, controls);

      const classRow = document.createElement('div');
      classRow.className = 'class-visibility-row';

      const visLabel = document.createElement('span');
      visLabel.className = 'subject-max-label';
      visLabel.textContent = 'Visible to:';
      classRow.appendChild(visLabel);

      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = `class-pill-toggle${sub.allClasses !== false ? ' active' : ''}`;
      allBtn.textContent = 'All Classes';
      allBtn.addEventListener('click', () => {
        sub.allClasses = true;
        sub.classes = [];
        persistCatalogLocally();
        renderAdminSubjectsList();
      });
      classRow.appendChild(allBtn);

      [
        { key: 'nurseryToUkg', label: 'Nursery–UKG' },
        { key: '1to2', label: 'Class 1–2' },
        { key: '3to12', label: 'Class 3–12' },
        { key: '5plus', label: 'Class 5+' }
      ].forEach((preset) => {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = 'class-pill-toggle class-pill-preset';
        pBtn.textContent = preset.label;
        pBtn.addEventListener('click', () => {
          sub.allClasses = false;
          sub.classes = getPresetClassesList(preset.key);
          persistCatalogLocally();
          renderAdminSubjectsList();
        });
        classRow.appendChild(pBtn);
      });

      state.catalog.classes.forEach((clsName) => {
        const isOn = sub.allClasses === false && Array.isArray(sub.classes) && sub.classes.includes(clsName);
        const clsBtn = document.createElement('button');
        clsBtn.type = 'button';
        clsBtn.className = `class-pill-toggle${isOn ? ' active' : ''}`;
        clsBtn.textContent = clsName;
        clsBtn.addEventListener('click', () => {
          if (sub.allClasses !== false) {
            sub.allClasses = false;
            sub.classes = [clsName];
          } else {
            const set = new Set(sub.classes || []);
            if (set.has(clsName)) {
              set.delete(clsName);
            } else {
              set.add(clsName);
            }
            sub.classes = Array.from(set);
          }
          persistCatalogLocally();
          renderAdminSubjectsList();
        });
        classRow.appendChild(clsBtn);
      });

      card.append(top, classRow);
      el.adminSubjectsList.appendChild(card);
    });
  }

  function handleApplyBulkExamMax() {
    const val = Number(el.adminBulkExamMaxInput.value);
    if (!Number.isFinite(val) || val <= 0) return;

    const examType = state.editingAdminExam;
    if (!state.catalog.examDefaultMax) state.catalog.examDefaultMax = {};
    state.catalog.examDefaultMax[examType] = val;

    state.catalog.subjects.forEach((sub) => {
      setSubjectMaxForExam(sub.name, examType, val);
    });

    persistCatalogLocally();
    renderAdminSubjectsList();
    renderAdminExamsList();
  }

  function renderAdminExamsList() {
    el.adminExamsList.innerHTML = '';
    state.catalog.examTypes.forEach((examName, idx) => {
      const row = document.createElement('div');
      row.className = 'admin-item-row';

      const nameEl = document.createElement('strong');
      nameEl.textContent = examName;

      const right = document.createElement('div');
      right.className = 'subject-item-controls';

      const lbl = document.createElement('span');
      lbl.className = 'subject-max-label';
      lbl.textContent = 'Default Max:';

      const maxInput = document.createElement('input');
      maxInput.type = 'number';
      maxInput.min = '1';
      maxInput.max = '1000';
      maxInput.value = getExamDefaultMax(examName);
      maxInput.className = 'subject-max-input';
      maxInput.addEventListener('input', () => {
        const val = Number(maxInput.value);
        if (val > 0) {
          if (!state.catalog.examDefaultMax) state.catalog.examDefaultMax = {};
          state.catalog.examDefaultMax[examName] = val;
          persistCatalogLocally();
          if (examName === state.editingAdminExam) {
            el.adminBulkExamMaxInput.value = val;
            renderAdminSubjectsList();
          }
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-remove';
      delBtn.innerHTML = '&times;';
      delBtn.title = `Remove ${examName}`;
      delBtn.addEventListener('click', () => {
        if (state.catalog.examTypes.length <= 1) return;
        state.catalog.examTypes.splice(idx, 1);
        persistCatalogLocally();
        renderAdminCatalogEditors();
      });

      right.append(lbl, maxInput, delBtn);
      row.append(nameEl, right);
      el.adminExamsList.appendChild(row);
    });
  }

  function renderAdminChipsList(container, items, onRemove) {
    container.innerHTML = '';
    items.forEach((val, idx) => {
      const chip = document.createElement('span');
      chip.className = 'chip-manage';
      chip.textContent = val;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-remove';
      btn.innerHTML = '&times;';
      btn.addEventListener('click', () => onRemove(idx));

      chip.appendChild(btn);
      container.appendChild(chip);
    });
  }

  function handleAdminAddSubject() {
    const name = el.adminNewSubjectName.value.trim();
    const scope = el.adminNewSubjectScope.value;
    if (!name) return;

    const allClasses = scope === 'all';
    const classes = allClasses ? [] : getPresetClassesList(scope);
    const existing = state.catalog.subjects.find((s) => s.name.toLowerCase() === name.toLowerCase());

    if (existing) {
      existing.allClasses = allClasses;
      existing.classes = classes;
    } else {
      state.catalog.subjects.push({
        name,
        maxMarks: state.catalog.defaultMaxMarks || 100,
        allClasses,
        classes
      });
      state.selectedTeacherSubjects.add(name);
    }

    el.adminNewSubjectName.value = '';
    persistCatalogLocally();
    renderAdminSubjectsList();
  }

  function handleAdminAddExam() {
    const name = el.adminNewExamInput.value.trim();
    const defMax = Number(el.adminNewExamDefaultMax.value) || 50;
    if (!name) return;

    if (!state.catalog.examTypes.some((e) => e.toLowerCase() === name.toLowerCase())) {
      state.catalog.examTypes.push(name);
    }
    if (!state.catalog.examDefaultMax) state.catalog.examDefaultMax = {};
    state.catalog.examDefaultMax[name] = defMax;

    el.adminNewExamInput.value = '';
    persistCatalogLocally();
    renderAdminCatalogEditors();
  }

  function handleAdminAddSession() {
    const val = el.adminNewSessionInput.value.trim();
    if (!val) return;
    if (!state.catalog.sessions.includes(val)) {
      state.catalog.sessions.push(val);
    }
    el.adminNewSessionInput.value = '';
    persistCatalogLocally();
    renderAdminCatalogEditors();
  }

  function handleAdminAddClass() {
    const val = el.adminNewClassInput.value.trim();
    if (!val) return;
    if (!state.catalog.classes.includes(val)) {
      state.catalog.classes.push(val);
    }
    el.adminNewClassInput.value = '';
    persistCatalogLocally();
    renderAdminCatalogEditors();
  }

  function renderGradingEditor() {
    const grading = state.catalog.grading || DEFAULT_GRADING;
    el.gradingScaleEditor.innerHTML = '';
    grading.thresholds.forEach((rule, idx) => {
      const row = document.createElement('div');
      row.className = 'grade-rule-row';

      const label = document.createElement('strong');
      label.textContent = `Grade ${rule.grade} (>= %)`;

      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '100';
      input.value = rule.min;
      input.dataset.idx = String(idx);
      input.addEventListener('input', () => {
        const val = Number(input.value);
        if (Number.isFinite(val)) {
          state.catalog.grading.thresholds[idx].min = Math.max(0, Math.min(100, val));
          persistCatalogLocally();
        }
      });

      row.append(label, input);
      el.gradingScaleEditor.appendChild(row);
    });
    el.requireSubjectPassCheckbox.checked = Boolean(grading.requireSubjectPass);
    el.requireSubjectPassCheckbox.onchange = () => {
      state.catalog.grading.requireSubjectPass = el.requireSubjectPassCheckbox.checked;
      persistCatalogLocally();
    };
  }

  function resetGradingDefaults() {
    state.catalog.grading = structuredCloneFallback(DEFAULT_GRADING);
    persistCatalogLocally();
    renderGradingEditor();
  }

  async function handleAdminSaveCatalog() {
    const defMax = Number(el.adminDefaultMaxInput.value);
    if (Number.isFinite(defMax) && defMax > 0) {
      state.catalog.defaultMaxMarks = defMax;
    }

    const parsedGradeOpts = el.adminGradeOnlyOptionsInput.value
      .split(',').map((s) => s.trim()).filter(Boolean);
    if (parsedGradeOpts.length > 0) {
      state.catalog.gradeOnlyOptions = parsedGradeOpts;
    }

    el.gradingScaleEditor.querySelectorAll('input[data-idx]').forEach((input) => {
      const idx = Number(input.dataset.idx);
      const val = Number(input.value);
      if (Number.isFinite(val)) {
        state.catalog.grading.thresholds[idx].min = Math.max(0, Math.min(100, val));
      }
    });
    const minPassRule = state.catalog.grading.thresholds[state.catalog.grading.thresholds.length - 1];
    state.catalog.grading.passThreshold = minPassRule ? minPassRule.min : 33;
    state.catalog.grading.requireSubjectPass = el.requireSubjectPassCheckbox.checked;
    state.catalog.updatedAt = Date.now();

    saveJson(STORAGE_KEYS.CATALOG, state.catalog);
    renderTeacherDropdowns();
    updateTeacherExamMaxDisplay();
    renderTeacherSubjectsGrid();
    updateAdminKpis();

    if (isHostedInAppsScript() || getActiveGasUrl()) {
      el.adminCatalogStatus.textContent = 'Saving to Master Google Sheet...';
      try {
        const res = await callBackend('saveConfig', {
          config: state.catalog,
          token: state.adminToken
        });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Failed to publish config.');
        if (res.masterSheetUrl) {
          state.masterSheetUrl = res.masterSheetUrl;
          saveJson(STORAGE_KEYS.MASTER_URL, state.masterSheetUrl);
          updateMasterSheetLink();
        }
        el.adminCatalogStatus.textContent = `Saved to Master Google Sheet (${res.masterSheetName || 'Marks Portal - Master Config'})!`;
      } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        if (/expired|unauthorized/i.test(msg)) {
          clearAdminSession();
          el.adminCatalogStatus.textContent = 'Admin session expired (changes saved locally). Please sign in again to publish.';
          handleAdminNavClick();
        } else {
          el.adminCatalogStatus.textContent = `Master Sheet save failed: ${msg}`;
        }
      }
    } else {
      el.adminCatalogStatus.textContent = 'Configuration saved locally!';
    }
  }

  // -------------------------
  // Admin Settings & Account Credentials
  // -------------------------
  function renderAdminSettingsTab() {
    const activeUrl = getActiveGasUrl();
    const htmlUrl = String(HTML_CFG.GOOGLE_SCRIPT_URL || '').trim();
    if (activeUrl) {
      el.htmlConfigNotice.textContent = `Active Google Script URL: ${activeUrl}${htmlUrl && !state.config.gasUrl ? ' (from index.html / api.js)' : ''}`;
      el.htmlConfigNotice.classList.remove('hidden');
    } else {
      el.htmlConfigNotice.classList.add('hidden');
    }

    el.gasUrlInput.value = state.config.gasUrl || '';
    el.autoSyncCheckbox.checked = state.config.autoSync !== false;
    el.connectionTestMsg.textContent = '';

    el.adminNewIdInput.value = state.adminId || '';
    el.adminCurrentPasswordInput.value = '';
    el.adminNewPasswordInput.value = '';
    el.adminConfirmPasswordInput.value = '';
    el.adminCredsMsg.classList.add('hidden');
  }

  async function testGasConnection() {
    const url = el.gasUrlInput.value.trim() || getActiveGasUrl();
    if (!url && !isHostedInAppsScript()) {
      el.connectionTestMsg.textContent = 'Please paste your Google Apps Script Web App URL first.';
      el.connectionTestMsg.style.color = '#b91c1c';
      return;
    }

    el.testConnectionBtn.disabled = true;
    el.connectionTestMsg.textContent = 'Testing connection...';
    el.connectionTestMsg.style.color = '#5a6a85';

    try {
      const data = await callBackend('ping', {}, url);
      if (data && data.ok) {
        el.connectionTestMsg.textContent = `Success: ${data.message || 'Connected!'}`;
        el.connectionTestMsg.style.color = '#15803d';
      } else {
        throw new Error((data && data.error) || 'Invalid response.');
      }
    } catch (err) {
      el.connectionTestMsg.textContent = `Connection failed: ${err.message || err}`;
      el.connectionTestMsg.style.color = '#b91c1c';
    } finally {
      el.testConnectionBtn.disabled = false;
    }
  }

  function saveSheetsConfig() {
    state.config = {
      gasUrl: el.gasUrlInput.value.trim(),
      autoSync: el.autoSyncCheckbox.checked
    };
    saveJson(STORAGE_KEYS.CONFIG, state.config);
    updateHeaderStatus();
    el.connectionTestMsg.textContent = 'Google Sheets connection settings saved!';
    el.connectionTestMsg.style.color = '#15803d';

    if (getActiveGasUrl()) {
      fetchRemoteBootstrap(false);
    }
  }

  async function handleSaveAdminCreds() {
    const currentPassword = el.adminCurrentPasswordInput.value;
    const newAdminId = el.adminNewIdInput.value.trim();
    const newPassword = el.adminNewPasswordInput.value;
    const confirmPw = el.adminConfirmPasswordInput.value;

    el.adminCredsMsg.classList.remove('hidden');

    if (!currentPassword) {
      el.adminCredsMsg.textContent = 'Please enter your current password.';
      el.adminCredsMsg.style.color = '#b91c1c';
      return;
    }
    if (!newAdminId) {
      el.adminCredsMsg.textContent = 'Admin ID cannot be empty.';
      el.adminCredsMsg.style.color = '#b91c1c';
      return;
    }
    if (newPassword.length < 4) {
      el.adminCredsMsg.textContent = 'New password must be at least 4 characters.';
      el.adminCredsMsg.style.color = '#b91c1c';
      return;
    }
    if (newPassword !== confirmPw) {
      el.adminCredsMsg.textContent = 'New password and confirmation do not match.';
      el.adminCredsMsg.style.color = '#b91c1c';
      return;
    }

    el.saveAdminCredsBtn.disabled = true;
    el.adminCredsMsg.textContent = 'Updating credentials on Google Apps Script...';
    el.adminCredsMsg.style.color = '#5a6a85';

    try {
      const res = await callBackend('updateAdminCredentials', {
        token: state.adminToken,
        currentPassword,
        newAdminId,
        newPassword
      });

      if (!res || !res.ok) {
        throw new Error((res && res.error) || 'Failed to update credentials.');
      }

      state.adminId = res.adminId || newAdminId;
      saveSession(STORAGE_KEYS.ADMIN_ID, state.adminId);
      updateAuthNavUi();

      el.adminCurrentPasswordInput.value = '';
      el.adminNewPasswordInput.value = '';
      el.adminConfirmPasswordInput.value = '';
      el.adminCredsMsg.textContent = 'Admin ID & Password updated securely in Code.gs!';
      el.adminCredsMsg.style.color = '#15803d';
    } catch (err) {
      el.adminCredsMsg.textContent = err && err.message ? err.message : String(err);
      el.adminCredsMsg.style.color = '#b91c1c';
    } finally {
      el.saveAdminCredsBtn.disabled = false;
    }
  }

  // -------------------------
  // Header Status & CSV Export
  // -------------------------
  function updateHeaderStatus(overrideState) {
    if (isHostedInAppsScript()) {
      el.sheetStatusBadge.className = 'status-pill status-connected';
      el.sheetStatusText.textContent = 'Google Sheets: Connected';
      return;
    }

    const url = getActiveGasUrl();
    if (!url) {
      el.sheetStatusBadge.className = 'status-pill status-unconfigured';
      el.sheetStatusText.textContent = 'Google Sheets: Not Connected';
      return;
    }

    if (overrideState === 'error') {
      el.sheetStatusBadge.className = 'status-pill status-error';
      el.sheetStatusText.textContent = 'Google Sheets: Sync Error';
    } else {
      el.sheetStatusBadge.className = 'status-pill status-connected';
      el.sheetStatusText.textContent = 'Google Sheets: Ready';
    }
  }

  function exportCurrentCsv() {
    const exam = state.currentExam;
    if (!exam) return;

    recalculateAll();
    const isGradeOnly = exam.entryMode === 'grades';
    const gradeCols = isGradeOnly ? getGradeOnlyColumns(exam.subjects) : [];
    const headers = isGradeOnly
      ? [
          'Session', 'Exam Type', 'Class', 'Section', 'Roll No', 'Student Name',
          ...gradeCols.map((gc) => gc.component === 'Grade' ? gc.subjectName : `${gc.subjectName} (${gc.component})`),
          'Overall Grade'
        ]
      : [
          'Session', 'Exam Type', 'Class', 'Section', 'Roll No', 'Student Name',
          ...exam.subjects.map((s) => `${s.name} (Max ${s.maxMarks})`),
          'Obtained Marks', 'Total Max', 'Percentage (%)', 'Grade', 'Position'
        ];

    const lines = [headers.map(csvEscape).join(',')];

    getSortedStudents().forEach((st, idx) => {
      const row = isGradeOnly
        ? [
            exam.session,
            exam.examType,
            exam.className,
            exam.section || '-',
            st.rollNo || String(idx + 1),
            st.name || `Student ${idx + 1}`,
            ...gradeCols.map((gc) => {
              if (st.absent && (st.absent[gc.key] || (gc.component === 'Grade' && st.absent[gc.subjectName]))) return 'AB';
              return (st.grades && (st.grades[gc.key] || (gc.component === 'Grade' ? st.grades[gc.subjectName] : ''))) || '-';
            }),
            st.grade
          ]
        : [
            exam.session,
            exam.examType,
            exam.className,
            exam.section || '-',
            st.rollNo || String(idx + 1),
            st.name || `Student ${idx + 1}`,
            ...exam.subjects.map((sub) => {
              if (st.absent && st.absent[sub.name]) return 'AB';
              const val = st.marks[sub.name];
              return val === '' || val === undefined ? 0 : val;
            }),
            st.obtained,
            st.totalMax,
            st.percentage.toFixed(2),
            st.grade,
            st.positionLabel
          ];
      lines.push(row.map(csvEscape).join(','));
    });

    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const secPart = exam.section ? `_${exam.section}` : '';
    a.href = url;
    a.download = `${exam.session}_${exam.examType}_${exam.className}${secPart}.csv`.replace(/[^a-zA-Z0-9._-]+/g, '_');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // -------------------------
  // Utilities
  // -------------------------
  function mergeCatalogDefaults(saved) {
    const base = structuredCloneFallback(DEFAULT_CATALOG);
    if (!saved || typeof saved !== 'object') return base;

    const normalizedSubjects = Array.isArray(saved.subjects) && saved.subjects.length
      ? saved.subjects.map((s) => ({
          name: s.name,
          maxMarks: Number(s.maxMarks) || base.defaultMaxMarks,
          allClasses: s.allClasses !== undefined ? Boolean(s.allClasses) : true,
          classes: Array.isArray(s.classes) ? s.classes : []
        }))
      : base.subjects;

    const rawGradeOpts = Array.isArray(saved.gradeOnlyOptions) && saved.gradeOnlyOptions.length
      ? saved.gradeOnlyOptions
      : base.gradeOnlyOptions;
    const normalizedGradeOpts = rawGradeOpts.join(',') === 'A+,A,B+,B,C,D'
      ? [...DEFAULT_GRADE_ONLY_OPTIONS]
      : rawGradeOpts;

    return {
      sessions: Array.isArray(saved.sessions) && saved.sessions.length ? saved.sessions : base.sessions,
      examTypes: Array.isArray(saved.examTypes) && saved.examTypes.length ? saved.examTypes : base.examTypes,
      classes: Array.isArray(saved.classes) && saved.classes.length ? saved.classes : base.classes,
      gradeOnlyClasses: Array.isArray(saved.gradeOnlyClasses) ? saved.gradeOnlyClasses : base.gradeOnlyClasses,
      gradeOnlyOptions: normalizedGradeOpts,
      defaultMaxMarks: Number(saved.defaultMaxMarks) > 0 ? Number(saved.defaultMaxMarks) : base.defaultMaxMarks,
      examDefaultMax: saved.examDefaultMax && typeof saved.examDefaultMax === 'object'
        ? { ...base.examDefaultMax, ...saved.examDefaultMax }
        : base.examDefaultMax,
      examSubjectMax: saved.examSubjectMax && typeof saved.examSubjectMax === 'object'
        ? saved.examSubjectMax
        : {},
      subjects: normalizedSubjects,
      grading: saved.grading && Array.isArray(saved.grading.thresholds) ? saved.grading : base.grading,
      updatedAt: Number(saved.updatedAt) || 0
    };
  }

  function closeModal(modalId) {
    const node = document.getElementById(modalId);
    if (node) node.classList.add('hidden');
  }

  function buildRecordId(session, examType, className, section) {
    return [session, examType, className, section || 'none']
      .map((s) => String(s).trim().toLowerCase())
      .join('__');
  }

  function formatOrdinal(n) {
    if (!Number.isFinite(n) || n <= 0) return '-';
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
    switch (n % 10) {
      case 1: return `${n}st`;
      case 2: return `${n}nd`;
      case 3: return `${n}rd`;
      default: return `${n}th`;
    }
  }

  function gradeClass(grade) {
    switch (grade) {
      case 'A+': return 'grade-aplus';
      case 'A': return 'grade-a';
      case 'A1': return 'grade-a1';
      case 'A2': return 'grade-a2';
      case 'B+':
      case 'B': return 'grade-b';
      case 'B1': return 'grade-b1';
      case 'B2': return 'grade-b2';
      case 'C': return 'grade-c';
      case 'C1': return 'grade-c1';
      case 'C2': return 'grade-c2';
      case 'D': return 'grade-d';
      case 'E': return 'grade-e';
      case 'No Grade':
      case '-': return 'grade-none';
      default: return 'grade-f';
    }
  }

  function positionClass(pos) {
    if (pos === 1) return 'pos-top-1';
    if (pos === 2) return 'pos-top-2';
    if (pos === 3) return 'pos-top-3';
    return 'pos-other';
  }

  function formatNumber(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  }

  function formatDateTime(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString();
    } catch (e) {
      return iso;
    }
  }

  function csvEscape(val) {
    const str = String(val === null || val === undefined ? '' : val);
    return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function generateUid() {
    return 'st_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function loadSession(key, fallback) {
    try {
      const val = sessionStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveSession(key, value) {
    try {
      if (value) {
        sessionStorage.setItem(key, value);
      } else {
        sessionStorage.removeItem(key);
      }
    } catch (e) {
      // Ignore sessionStorage errors
    }
  }

  function structuredCloneFallback(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  init();
})();
