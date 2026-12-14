'use strict';

const WINTER_DEPOTS = [
  'KI', 'BKL', 'DKJ', 'BDCR', 'MTMP', 'NKD', 'CDRG', 'JMKT',
  'KRMR', 'MTPI', 'RDM', 'BPA', 'SKZR', 'MAGH', 'KZJ', 'ALER',
  'MLY', 'SNF', 'VKB', 'TDU', 'SEM', 'BIDR', 'UDGR'
];

const OFFICE_SECTIONS = [
  'TECHNICAL', 'DRAWING', 'WORKS', 'TENDERS', 'BUDGET',
  'CMD POSITION', 'ESTIMATES', 'STORES', 'HT METER', 'ESTABLISHMENT'
];

const FIELD_BRANCHES = ['OHE', 'PSI', 'RCC', 'VEH', 'TPC'];

const SUB_DIVISIONS = ['DEE/TRD/SC', 'ADEE/TRD/KZJ', 'ADEE/TRD/BPA', 'ADEE/TRD/TDU'];

const DEPARTMENT_FIELD_DEFS = {
  TECHNICAL: ['Project / Site', 'Work Category', 'Technical Issue', 'Action Taken', 'Measurement / Output'],
  DRAWING: ['Drawing Name / Description', 'Section', 'Contractor', 'Review Status', 'Remarks'],
  WORKS: ['T.No. / LOA No.', 'Plan Head / Year', 'Firm Name', 'Supervisor / Depot', 'LOA Amount / DOC'],
  TENDERS: ['Tender No.', 'Published / Opening Date', 'Advised Value (INR)', 'Awarded Cost / LOA', 'Firm Name / Stage'],
  BUDGET: ['P.B. No. / Demand', 'Budget Grant 26-27', 'MBG 26-27', 'Expenditure', 'Balance / Pending Bills'],
  'CMD POSITION': ['TSS', 'Existing CMD (MVA)', 'Proposed CMD (MVA)', 'HT Application No.', 'Agreement / Status'],
  ESTIMATES: ['Description of Estimate', 'Department / Alloc.', 'Amount (000s)', 'Status', 'Remarks'],
  STORES: ['Item Name', 'Item Code', 'Quantity Received', 'Quantity Issued', 'Stock Balance'],
  'HT METER': ['Month & TSS', 'CMD (kVA)', 'RMD (kVA)', 'Consumption (kWh)', 'Charges & Penalty (INR)'],
  ESTABLISHMENT: ['Employee / Staff Name', 'Request Type', 'Reference Number', 'Effective Date', 'Approval Status']
};

// Strictly segregated table registry — each dataset stays in its own table
const TABLE_CONFIG = {
  glance_metrics: {
    columns: ['tile_group', 'label', 'value', 'unit', 'sort_order'],
    required: ['tile_group', 'label', 'value'],
    orderBy: 'sort_order ASC, id ASC',
    filterColumn: 'tile_group'
  },
  depots_master: {
    columns: ['sl_no', 'code', 'name'],
    required: ['code', 'name'],
    orderBy: 'sl_no ASC, id ASC'
  },
  tss_master: {
    columns: ['sl_no', 'code', 'name'],
    required: ['code', 'name'],
    orderBy: 'sl_no ASC, id ASC'
  },
  km_locations: {
    columns: ['depot', 'tss_name', 'tss_km', 'ssp_name', 'ssp_km', 'sp_name', 'sp_km', 'sort_order'],
    required: ['depot'],
    orderBy: 'sort_order ASC, id ASC',
    filterColumn: 'depot'
  },
  ohe_side: {
    columns: ['sl_no', 'sub_division', 'depot_name'],
    required: ['sub_division', 'depot_name'],
    orderBy: 'sl_no ASC, id ASC',
    filterColumn: 'sub_division'
  },
  psi_side: {
    columns: ['sl_no', 'sub_division', 'tss_name'],
    required: ['sub_division', 'tss_name'],
    orderBy: 'sl_no ASC, id ASC',
    filterColumn: 'sub_division'
  },
  org_tree: {
    columns: ['level', 'sub_division', 'designation', 'officer_name', 'phone', 'sort_order'],
    required: ['level', 'sub_division', 'designation'],
    orderBy: 'sort_order ASC, id ASC',
    filterColumn: 'sub_division'
  },
  org_jurisdictions: {
    columns: ['record_type', 'sub_division', 'officer_name', 'item_value', 'sort_order'],
    required: ['record_type', 'sub_division', 'item_value'],
    orderBy: 'sort_order ASC, id ASC',
    filterColumn: 'sub_division'
  },
  gmail_users: {
    columns: ['sl_no', 'office_depot', 'gmail_id', 'access_role'],
    required: ['office_depot', 'gmail_id', 'access_role'],
    orderBy: 'sl_no ASC, id ASC',
    filterColumn: 'access_role'
  },
  winter_drive: {
    columns: ['sl_no', 'item_name', 'values_json', 'cum_value', 'sort_order'],
    required: ['item_name'],
    orderBy: 'sort_order ASC, id ASC'
  },
  stiffners: {
    columns: ['depot', 'total_target', 'cumulative', 'balance', 'on_date', 'remarks', 'sort_order'],
    required: ['depot'],
    orderBy: 'sort_order ASC, id ASC'
  },
  lr_driver: {
    columns: ['depot', 'tcar_no', 'driver_name', 'phone_cug', 'lr_section', 'lr_taken_on', 'due_date', 'remarks', 'sort_order'],
    required: ['depot'],
    orderBy: 'sort_order ASC, id ASC',
    filterColumn: 'depot'
  },
  pcee_drive: {
    columns: [
      'depot', 'trees_cut', 'trees_pruned', 'bonds_checked',
      'missing_bonds_provided', 'loc_checked_insulation',
      'bonds_provided_insulation', 'insulator_cleaned', 'remarks', 'sort_order'
    ],
    required: ['depot'],
    orderBy: 'sort_order ASC, id ASC'
  },
  office_section_items: {
    columns: [
      'section_name', 'depot_code', 'subsection', 'employee_id', 'employee_name', 'designation', 'email',
      'submission_date', 'work_title', 'work_description',
      'field_1', 'field_2', 'field_3', 'field_4', 'field_5',
      'status', 'priority', 'due_date', 'remarks', 'extra_json'
    ],
    required: ['section_name', 'work_title'],
    orderBy: 'id ASC',
    filterColumn: 'section_name'
  },
  field_depot_progress: {
    columns: ['branch', 'sub_division', 'depot_or_unit', 'activity', 'target', 'completed', 'balance', 'status', 'as_on_date', 'remarks'],
    required: ['branch', 'depot_or_unit', 'activity'],
    orderBy: 'id DESC',
    filterColumn: 'branch'
  }
};

const DEPT_WATCH_TABLES = [
  'glance_metrics',
  'depots_master',
  'tss_master',
  'km_locations',
  'ohe_side',
  'psi_side',
  'winter_drive',
  'stiffners',
  'lr_driver',
  'pcee_drive',
  'field_depot_progress',
  'office_section_items'
];

const SESSION_COOKIE = 'trd_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const SECTION_SUBSECTION_SCHEMAS = {
  BUDGET: {
    'SRDEE INSTRUCTIONS': [
      { key: 'sr_no', label: 'S.No', type: 'text' },
      { key: 'instruction', label: 'Sr.DEE Instruction / Action Item', type: 'textarea', required: true },
      { key: 'target_date', label: 'Target Date', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'BUDGET WORKS': [
      { key: 'plan_head', label: 'Plan Head (PH 3600 CAP / PH 3600 RRSK / PH 3500 CAP)', type: 'select', options: ['PH 3600 CAP', 'PH 3600 RRSK', 'PH 3500 CAP'], required: true },
      { key: 'description', label: 'Description / Work Name', type: 'textarea', required: true },
      { key: 'bg_2025_26', label: 'BG 2025-26 (Rs. in Cr/Lakhs)', type: 'text' },
      { key: 'rg_2025_26', label: 'RG 2025-26', type: 'text' },
      { key: 'fg_2025_26', label: 'FG 2025-26', type: 'text' },
      { key: 'actual_exp', label: 'Actual Expenditure', type: 'text' },
      { key: 'balance', label: 'Balance', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'BUDGET REVENUE': [
      { key: 'pu_code', label: 'PU Code (PU-32 / PU-28 & 99)', type: 'select', options: ['PU-32', 'PU-28 & 99', 'Other'], required: true },
      { key: 'description', label: 'Revenue Head / Description', type: 'textarea', required: true },
      { key: 'allotment', label: 'Allotment / Grant', type: 'text' },
      { key: 'expenditure', label: 'Expenditure', type: 'text' },
      { key: 'balance', label: 'Balance', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'CR TO BE DRAWN': [
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'agency', label: 'Agency / Contractor', type: 'text' },
      { key: 'cr_amount', label: 'CR Amount to be Drawn', type: 'text', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'PH 3600 All Works': [
      { key: 'law_no', label: 'LAW / Pink Book Item No', type: 'text' },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'sanctioned_cost', label: 'Sanctioned Cost', type: 'text' },
      { key: 'exp_upto_date', label: 'Expenditure Upto Date', type: 'text' },
      { key: 'outlay_2025_26', label: 'Outlay 2025-26', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'Pending bills in account': [
      { key: 'bill_no', label: 'Bill No / CO6 No', type: 'text', required: true },
      { key: 'contractor', label: 'Contractor / Firm', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea' },
      { key: 'bill_amount', label: 'Bill Amount', type: 'text', required: true },
      { key: 'submitted_date', label: 'Submitted Date', type: 'text' },
      { key: 'status', label: 'Accounts Status', type: 'select', options: ['Pending', 'Under Passing', 'Passed', 'Returned'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  },
  'CMD POSITION': {
    'CMD DATA': [
      { key: 'tss', label: 'TSS Name', type: 'text', required: true },
      { key: 'existing_cmd', label: 'Existing CMD (MVA)', type: 'text' },
      { key: 'proposed_cmd', label: 'Proposed CMD (MVA)', type: 'text' },
      { key: 'hq_approval', label: 'HQ Approval', type: 'text' },
      { key: 'ht_application_no', label: 'HT Application No', type: 'text' },
      { key: 'date_applied', label: 'Date Applied', type: 'text' },
      { key: 'dev_charges_estimate', label: 'Dev Charges Estimate / Paid', type: 'text' },
      { key: 'sd_estimate', label: 'SD Estimate / Paid', type: 'text' },
      { key: 'agreement_made_on', label: 'Agreement Made On', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  },
  DRAWING: {
    'SRDEE INSTRUCTIONS': [
      { key: 'sr_no', label: 'S.No', type: 'text' },
      { key: 'instruction', label: 'Sr.DEE Instruction', type: 'textarea', required: true },
      { key: 'target_date', label: 'Target Date', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    DRAWINGS: [
      { key: 'drawing_no', label: 'Drawing No', type: 'text', required: true },
      { key: 'description', label: 'Description / Drawing Name', type: 'textarea', required: true },
      { key: 'section_location', label: 'Section / Location', type: 'text' },
      { key: 'contractor', label: 'Contractor / Agency', type: 'text' },
      { key: 'status', label: 'Approval Status', type: 'select', options: ['Pending', 'Under Review', 'Approved', 'Returned'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  },
  ESTIMATES: {
    ESTIMATES: [
      { key: 'category', label: 'Estimate Category', type: 'select', options: ['Detailed Estimates Position', 'Proposals Position / Umbrella 2026-27', 'Other Dept Proposals', 'Tenders to be Floated', 'Works to be Dropped'], required: true },
      { key: 'work_name', label: 'Name of Work / Proposal', type: 'textarea', required: true },
      { key: 'estimated_cost', label: 'Estimated Cost', type: 'text' },
      { key: 'allocation', label: 'Allocation / Plan Head', type: 'text' },
      { key: 'stage', label: 'Current Stage', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Sanctioned', 'Dropped'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  },
  'HT METER': {
    'SRDEE INSTRUCTIONS': [
      { key: 'sr_no', label: 'S.No', type: 'text' },
      { key: 'instruction', label: 'Sr.DEE Instruction', type: 'textarea', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'NOV-2026': [
      { key: 'tss', label: 'TSS', type: 'text', required: true },
      { key: 'cmd', label: 'CMD', type: 'text' },
      { key: 'rmd', label: 'RMD', type: 'text' },
      { key: 'consumption', label: 'Consumption (kWh / kVAh)', type: 'text' },
      { key: 'charges', label: 'Charges (Rs.)', type: 'text' },
      { key: 'tariff', label: 'Tariff', type: 'text' },
      { key: 'penalty_amount', label: 'Penalty Amount Paid', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'OCT-2026': [
      { key: 'tss', label: 'TSS', type: 'text', required: true },
      { key: 'cmd', label: 'CMD', type: 'text' },
      { key: 'rmd', label: 'RMD', type: 'text' },
      { key: 'consumption', label: 'Consumption (kWh / kVAh)', type: 'text' },
      { key: 'charges', label: 'Charges (Rs.)', type: 'text' },
      { key: 'tariff', label: 'Tariff', type: 'text' },
      { key: 'penalty_amount', label: 'Penalty Amount Paid', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'SEP-2026': [
      { key: 'tss', label: 'TSS', type: 'text', required: true },
      { key: 'cmd', label: 'CMD', type: 'text' },
      { key: 'rmd', label: 'RMD', type: 'text' },
      { key: 'consumption', label: 'Consumption (kWh / kVAh)', type: 'text' },
      { key: 'charges', label: 'Charges (Rs.)', type: 'text' },
      { key: 'tariff', label: 'Tariff', type: 'text' },
      { key: 'penalty_amount', label: 'Penalty Amount Paid', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'AUG-2026': [
      { key: 'tss', label: 'TSS', type: 'text', required: true },
      { key: 'cmd', label: 'CMD', type: 'text' },
      { key: 'rmd', label: 'RMD', type: 'text' },
      { key: 'consumption', label: 'Consumption (kWh / kVAh)', type: 'text' },
      { key: 'charges', label: 'Charges (Rs.)', type: 'text' },
      { key: 'tariff', label: 'Tariff', type: 'text' },
      { key: 'penalty_amount', label: 'Penalty Amount Paid', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'JUL-2026': [
      { key: 'tss', label: 'TSS', type: 'text', required: true },
      { key: 'cmd', label: 'CMD', type: 'text' },
      { key: 'rmd', label: 'RMD', type: 'text' },
      { key: 'consumption', label: 'Consumption (kWh / kVAh)', type: 'text' },
      { key: 'charges', label: 'Charges (Rs.)', type: 'text' },
      { key: 'tariff', label: 'Tariff', type: 'text' },
      { key: 'penalty_amount', label: 'Penalty Amount Paid', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  },
  TENDERS: {
    QUOTATIONS: [
      { key: 'quotation_no', label: 'Quotation No', type: 'text', required: true },
      { key: 'work_name', label: 'Description of Work / Supply', type: 'textarea', required: true },
      { key: 'estimated_value', label: 'Estimated Value', type: 'text' },
      { key: 'closing_date', label: 'Closing Date', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'TENDERS 2026-27': [
      { key: 'portal', label: 'Portal (IREPS / GEM)', type: 'select', options: ['IREPS', 'GEM'], required: true },
      { key: 'tender_no', label: 'Tender No', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'tender_value', label: 'Tender Value', type: 'text' },
      { key: 'opening_date', label: 'Opening Date', type: 'text' },
      { key: 'status', label: 'Stage / Status', type: 'select', options: ['Floated', 'Under Evaluation', 'LOA Issued', 'Discharged'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'LOA ISSUED IN 2026-27': [
      { key: 'loa_no', label: 'LOA No & Date', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'contractor', label: 'Contractor / Agency', type: 'text', required: true },
      { key: 'loa_value', label: 'LOA Value', type: 'text' },
      { key: 'completion_period', label: 'Completion Period', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'TENDERS DISCHARGED': [
      { key: 'tender_no', label: 'Tender No', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'discharge_reason', label: 'Reason for Discharge', type: 'textarea', required: true },
      { key: 'discharge_date', label: 'Discharge Date', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  },
  WORKS: {
    'SRDEE INSTRUCTIONS': [
      { key: 'sr_no', label: 'S.No', type: 'text' },
      { key: 'instruction', label: 'Sr.DEE Instruction', type: 'textarea', required: true },
      { key: 'target_date', label: 'Target Date', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'RUNNING WORKS POSITION': [
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'contractor', label: 'Contractor', type: 'text' },
      { key: 'loa_value', label: 'LOA Value', type: 'text' },
      { key: 'physical_progress', label: 'Physical Progress (%)', type: 'text' },
      { key: 'financial_progress', label: 'Financial Progress (%)', type: 'text' },
      { key: 'tdc', label: 'Target Date of Completion (TDC)', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['In Progress', 'Pending', 'Completed', 'On Hold'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'WORK PAID BILLS': [
      { key: 'bill_no', label: 'Bill No', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'contractor', label: 'Contractor', type: 'text' },
      { key: 'paid_amount', label: 'Paid Amount', type: 'text', required: true },
      { key: 'paid_date', label: 'Paid Date', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'WORKS RUNNING BILLS': [
      { key: 'bill_no', label: 'CC / Running Bill No', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'contractor', label: 'Contractor', type: 'text' },
      { key: 'bill_amount', label: 'Bill Amount', type: 'text', required: true },
      { key: 'stage', label: 'Stage', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'Long pending works': [
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'contractor', label: 'Contractor', type: 'text' },
      { key: 'pending_since', label: 'Pending Since', type: 'text' },
      { key: 'reason', label: 'Reason for Pendency', type: 'textarea', required: true },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'DRM MONITORING WORKS': [
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'progress', label: 'Progress', type: 'text' },
      { key: 'tdc', label: 'TDC', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['In Progress', 'Pending', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'SSE Wise Works position': [
      { key: 'sse_depot', label: 'SSE / Depot', type: 'text', required: true },
      { key: 'work_name', label: 'Name of Work', type: 'textarea', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['In Progress', 'Pending', 'Completed'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'Serrvice contracts': [
      { key: 'contract_name', label: 'Service Contract Name', type: 'textarea', required: true },
      { key: 'contractor', label: 'Contractor / Agency', type: 'text' },
      { key: 'valid_upto', label: 'Valid Upto', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Expiring Soon', 'Expired'] },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'Depot availability': [
      { key: 'depot_name', label: 'Depot Name', type: 'text', required: true },
      { key: 'availability_details', label: 'Availability Details', type: 'textarea', required: true },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ],
    'Contract Summary': [
      { key: 'summary_item', label: 'Contract Summary Item', type: 'textarea', required: true },
      { key: 'total_contracts', label: 'Total Contracts', type: 'text' },
      { key: 'active_value', label: 'Active Value', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' }
    ]
  }
};

module.exports = {
  WINTER_DEPOTS,
  OFFICE_SECTIONS,
  FIELD_BRANCHES,
  SUB_DIVISIONS,
  DEPARTMENT_FIELD_DEFS,
  SECTION_SUBSECTION_SCHEMAS,
  TABLE_CONFIG,
  DEPT_WATCH_TABLES,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  MIME_TYPES
};
