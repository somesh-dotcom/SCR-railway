'use strict';

const ALL_REPORT_SHEET_OPTIONS = [
  { key: 'glance', label: 'TRD At A Glance' },
  ...['TECHNICAL', 'DRAWING', 'WORKS', 'TENDERS', 'BUDGET', 'STORES', 'BILLS', 'ESTABLISHMENT', 'DAR', 'IT'].map(s => ({
    key: `dept_${s}`,
    label: `${s} Dept`
  })),
  { key: 'depots_master', label: 'Depots-26' },
  { key: 'tss_master', label: 'TSS-27' },
  { key: 'km_locations', label: 'KM Locations' },
  { key: 'ohe_side', label: 'OHE Side' },
  { key: 'psi_side', label: 'PSI Side' },
  { key: 'winter_drive', label: 'Winter Drive' },
  { key: 'stiffners', label: 'Stiffners' },
  { key: 'lr_driver', label: 'LR of Driver' },
  { key: 'pcee_drive', label: 'PCEE Drive' },
  { key: 'field_progress', label: 'Field Progress Logs' }
];

const OFFICE_SECTIONS = [
  'TECHNICAL', 'DRAWING', 'WORKS', 'TENDERS', 'BUDGET',
  'CMD POSITION', 'ESTIMATES', 'STORES', 'HT METER', 'ESTABLISHMENT'
];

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

const DEPOT_WATCH_TABS = [
  { key: 'ohe_side', label: 'OHE Side (29)', table: 'ohe_side' },
  { key: 'psi_side', label: 'PSI Side (27)', table: 'psi_side' },
  { key: 'depots_master', label: 'Depots-26', table: 'depots_master' },
  { key: 'tss_master', label: 'TSS-27', table: 'tss_master' },
  { key: 'km_locations', label: 'KM Locations', table: 'km_locations' },
  { key: 'winter_drive', label: 'Winter Drive', table: 'winter_drive' },
  { key: 'stiffners', label: 'Stiffners', table: 'stiffners' },
  { key: 'pcee_drive', label: 'PCEE Drive', table: 'pcee_drive' },
  { key: 'lr_driver', label: 'LR of Driver', table: 'lr_driver' }
];

const GLANCE_SUBCATEGORIES = [
  { key: 'ALL', label: 'All Glance', mode: 'glance_all' },
  { key: 'RKM', label: 'RKM', mode: 'glance_group' },
  { key: 'TKM', label: 'TKM', mode: 'glance_group' },
  { key: 'SIDINGS', label: 'Sidings', mode: 'glance_group' },
  { key: 'DEPOTS', label: 'Depots (26)', mode: 'table', table: 'depots_master', glanceGroup: 'DEPOTS' },
  { key: 'TSS', label: 'TSS (27)', mode: 'table', table: 'tss_master', glanceGroup: 'TSS' },
  { key: 'SP', label: 'SP', mode: 'km_sp', glanceGroup: 'SP' },
  { key: 'SSP', label: 'SSP', mode: 'km_ssp', glanceGroup: 'SSP' },
  { key: 'LOCATIONS', label: 'All KM Locations', mode: 'table', table: 'km_locations' },
  { key: 'TPC', label: 'TPC', mode: 'glance_group' },
  { key: 'RCC', label: 'RCC', mode: 'glance_group' },
  { key: 'VEH', label: 'VEH', mode: 'glance_group' },
  { key: 'STAFF', label: 'Staff', mode: 'glance_group' }
];

const FIELD_BRANCH_MAP = {
  OHE: [
    { key: 'ohe_side', label: 'OHE Side (29)', type: 'table', table: 'ohe_side' },
    { key: 'winter_drive', label: 'Winter Drive', type: 'table', table: 'winter_drive' },
    { key: 'stiffners', label: 'Stiffners', type: 'table', table: 'stiffners' },
    { key: 'pcee_drive', label: 'PCEE Drive', type: 'table', table: 'pcee_drive' },
    { key: 'prog_OHE', label: 'OHE Progress', type: 'progress', branch: 'OHE' }
  ],
  PSI: [
    { key: 'psi_side', label: 'PSI Side (27)', type: 'table', table: 'psi_side' },
    { key: 'tss_master', label: 'TSS-27 Master', type: 'table', table: 'tss_master' },
    { key: 'km_locations', label: 'TSS-SSP-SP Locations', type: 'table', table: 'km_locations' },
    { key: 'prog_PSI', label: 'PSI Progress', type: 'progress', branch: 'PSI' }
  ],
  RCC: [
    { key: 'prog_RCC', label: 'RCC Progress', type: 'progress', branch: 'RCC' }
  ],
  VEH: [
    { key: 'lr_driver', label: 'LR of Driver', type: 'table', table: 'lr_driver' },
    { key: 'prog_VEH', label: 'VEH Progress', type: 'progress', branch: 'VEH' }
  ],
  TPC: [
    { key: 'prog_TPC', label: 'TPC Progress', type: 'progress', branch: 'TPC' }
  ]
};

const TABLE_SCHEMAS = {
  glance_metrics: {
    title: 'TRD/SC AT A GLANCE',
    subtitle: 'Segregated summary metrics (editing here reflects immediately on Dashboard KPIs)',
    fields: [
      { key: 'tile_group', label: 'Tile Group', type: 'select', options: ['RKM', 'TKM', 'SIDINGS', 'DEPOTS', 'TSS', 'SP', 'SSP', 'TPC', 'RCC', 'VEH', 'STAFF'], required: true },
      { key: 'label', label: 'Description / Parameter', type: 'text', required: true },
      { key: 'value', label: 'Value', type: 'text', required: true },
      { key: 'unit', label: 'Unit', type: 'text' },
      { key: 'sort_order', label: 'Order', type: 'number' }
    ]
  },
  depots_master: {
    title: 'DEPOTS-26 (Master List)',
    subtitle: 'Segregated list of TRD Depots from DEPOTS & TSS sheet',
    fields: [
      { key: 'sl_no', label: 'No.', type: 'number', required: true },
      { key: 'code', label: 'Code', type: 'text', required: true },
      { key: 'name', label: 'Depot Name', type: 'text', required: true }
    ]
  },
  tss_master: {
    title: 'TSS-27 (Master List)',
    subtitle: 'Segregated list of Traction Sub-Stations from DEPOTS & TSS sheet',
    fields: [
      { key: 'sl_no', label: 'No.', type: 'number', required: true },
      { key: 'code', label: 'Code', type: 'text', required: true },
      { key: 'name', label: 'TSS Name', type: 'text', required: true }
    ]
  },
  km_locations: {
    title: 'TSS-SSP-SP KM LOCATIONS',
    subtitle: 'Segregated KM locations by Depot',
    fields: [
      { key: 'depot', label: 'Depot', type: 'text', required: true },
      { key: 'tss_name', label: 'TSS', type: 'text' },
      { key: 'tss_km', label: 'TSS KM Location', type: 'text' },
      { key: 'ssp_name', label: 'SSP', type: 'text' },
      { key: 'ssp_km', label: 'SSP KM Location', type: 'text' },
      { key: 'sp_name', label: 'SP', type: 'text' },
      { key: 'sp_km', label: 'SP KM Location', type: 'text' }
    ]
  },
  ohe_side: {
    title: 'OHE SIDE — Sub-Division Wise Depots',
    subtitle: 'Segregated OHE Side dataset (29 units grouped by Sub-Division)',
    hasSubdivFilter: true,
    fields: [
      { key: 'sl_no', label: 'Sl No', type: 'number', required: true },
      { key: 'sub_division', label: 'Sub-Division', type: 'select', options: SUB_DIVISIONS, required: true },
      { key: 'depot_name', label: 'Depot / Unit', type: 'text', required: true }
    ]
  },
  psi_side: {
    title: 'PSI SIDE — Sub-Division Wise TSS',
    subtitle: 'Segregated PSI Side dataset (27 TSS grouped by Sub-Division)',
    hasSubdivFilter: true,
    fields: [
      { key: 'sl_no', label: 'Sl No', type: 'number', required: true },
      { key: 'sub_division', label: 'Sub-Division', type: 'select', options: SUB_DIVISIONS, required: true },
      { key: 'tss_name', label: 'TSS', type: 'text', required: true }
    ]
  },
  stiffners: {
    title: 'RRA STIFFNERS PROVISION ACROSS RRA CLAMP',
    subtitle: 'Segregated depot-wise Stiffners status (Balance auto-calculates when Target & Cumulative are numeric)',
    fields: [
      { key: 'depot', label: 'Depot', type: 'text', required: true },
      { key: 'total_target', label: 'Total Target', type: 'text' },
      { key: 'cumulative', label: 'Cumulative', type: 'text' },
      { key: 'balance', label: 'Balance (auto if blank)', type: 'text' },
      { key: 'on_date', label: 'On Date', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', full: true }
    ]
  },
  lr_driver: {
    title: 'T/CAR DRIVERS LR POSITION TO OTHER DIVISIONS AND ZONES',
    subtitle: 'Segregated LR of Driver table',
    fields: [
      { key: 'depot', label: 'Depot', type: 'text', required: true },
      { key: 'tcar_no', label: 'T/Car No', type: 'text' },
      { key: 'driver_name', label: 'Name of Driver', type: 'text' },
      { key: 'phone_cug', label: 'Phone No CUG', type: 'text' },
      { key: 'lr_section', label: 'LR Section', type: 'text' },
      { key: 'lr_taken_on', label: 'LR Taken On', type: 'text' },
      { key: 'due_date', label: 'Due Date', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', full: true }
    ]
  },
  pcee_drive: {
    title: 'DEPOT WISE PCEE DRIVE',
    subtitle: 'Segregated PCEE Drive metrics across 21 depots',
    fields: [
      { key: 'depot', label: 'Depot', type: 'text', required: true },
      { key: 'trees_cut', label: 'No. of Trees Cut', type: 'text' },
      { key: 'trees_pruned', label: 'No. of Trees Pruned', type: 'text' },
      { key: 'bonds_checked', label: 'Bonds Checked for Availability', type: 'text' },
      { key: 'missing_bonds_provided', label: 'Missing Bonds Provided', type: 'text' },
      { key: 'loc_checked_insulation', label: 'Loc. Checked for Insulation (T.Circuit)', type: 'text' },
      { key: 'bonds_provided_insulation', label: 'Bonds Provided with Insulation (T.Circuit)', type: 'text' },
      { key: 'insulator_cleaned', label: 'Insulators Cleaned in Vulnerable Area', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', full: true }
    ]
  },
  office_section_items: {
    title: 'Department Work Submission Register',
    subtitle: 'Each department stores its own users, submissions, and department-specific fields',
    fields: []
  },
  field_depot_progress: {
    title: 'Field Depot Progress Register',
    subtitle: 'Segregated progress entries per field branch (OHE, PSI, RCC, VEH, TPC)',
    fields: [
      { key: 'branch', label: 'Branch', type: 'select', options: ['OHE', 'PSI', 'RCC', 'VEH', 'TPC'], required: true },
      { key: 'sub_division', label: 'Sub-Division', type: 'select', options: ['', ...SUB_DIVISIONS] },
      { key: 'depot_or_unit', label: 'Depot / Unit / TSS', type: 'text', required: true },
      { key: 'activity', label: 'Activity / Drive Item', type: 'text', required: true, full: true },
      { key: 'target', label: 'Target', type: 'text' },
      { key: 'completed', label: 'Completed', type: 'text' },
      { key: 'balance', label: 'Balance (auto if blank)', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'In Progress', 'Completed'], required: true },
      { key: 'as_on_date', label: 'As On Date', type: 'text' },
      { key: 'remarks', label: 'Remarks', type: 'textarea', full: true }
    ]
  }
};

const ICON_EYE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
const ICON_EDIT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`;
const ICON_DELETE = `<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;

const SECTION_SUBSECTION_SCHEMAS = {
  "BUDGET": {
    "SRDEE INSTRUCTIONS": [
      {
        "key": "sr_no",
        "label": "S.No",
        "type": "text"
      },
      {
        "key": "instruction",
        "label": "Sr.DEE Instruction / Action Item",
        "type": "textarea",
        "required": true
      },
      {
        "key": "target_date",
        "label": "Target Date",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "BUDGET WORKS": [
      {
        "key": "plan_head",
        "label": "Plan Head (PH 3600 CAP / PH 3600 RRSK / PH 3500 CAP)",
        "type": "select",
        "options": [
          "PH 3600 CAP",
          "PH 3600 RRSK",
          "PH 3500 CAP"
        ],
        "required": true
      },
      {
        "key": "description",
        "label": "Description / Work Name",
        "type": "textarea",
        "required": true
      },
      {
        "key": "bg_2025_26",
        "label": "BG 2025-26 (Rs. in Cr/Lakhs)",
        "type": "text"
      },
      {
        "key": "rg_2025_26",
        "label": "RG 2025-26",
        "type": "text"
      },
      {
        "key": "fg_2025_26",
        "label": "FG 2025-26",
        "type": "text"
      },
      {
        "key": "actual_exp",
        "label": "Actual Expenditure",
        "type": "text"
      },
      {
        "key": "balance",
        "label": "Balance",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "BUDGET REVENUE": [
      {
        "key": "pu_code",
        "label": "PU Code (PU-32 / PU-28 & 99)",
        "type": "select",
        "options": [
          "PU-32",
          "PU-28 & 99",
          "Other"
        ],
        "required": true
      },
      {
        "key": "description",
        "label": "Revenue Head / Description",
        "type": "textarea",
        "required": true
      },
      {
        "key": "allotment",
        "label": "Allotment / Grant",
        "type": "text"
      },
      {
        "key": "expenditure",
        "label": "Expenditure",
        "type": "text"
      },
      {
        "key": "balance",
        "label": "Balance",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "CR TO BE DRAWN": [
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "agency",
        "label": "Agency / Contractor",
        "type": "text"
      },
      {
        "key": "cr_amount",
        "label": "CR Amount to be Drawn",
        "type": "text",
        "required": true
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "PH 3600 All Works": [
      {
        "key": "law_no",
        "label": "LAW / Pink Book Item No",
        "type": "text"
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "sanctioned_cost",
        "label": "Sanctioned Cost",
        "type": "text"
      },
      {
        "key": "exp_upto_date",
        "label": "Expenditure Upto Date",
        "type": "text"
      },
      {
        "key": "outlay_2025_26",
        "label": "Outlay 2025-26",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "Pending bills in account": [
      {
        "key": "bill_no",
        "label": "Bill No / CO6 No",
        "type": "text",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor / Firm",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea"
      },
      {
        "key": "bill_amount",
        "label": "Bill Amount",
        "type": "text",
        "required": true
      },
      {
        "key": "submitted_date",
        "label": "Submitted Date",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Accounts Status",
        "type": "select",
        "options": [
          "Pending",
          "Under Passing",
          "Passed",
          "Returned"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  },
  "CMD POSITION": {
    "CMD DATA": [
      {
        "key": "tss",
        "label": "TSS Name",
        "type": "text",
        "required": true
      },
      {
        "key": "existing_cmd",
        "label": "Existing CMD (MVA)",
        "type": "text"
      },
      {
        "key": "proposed_cmd",
        "label": "Proposed CMD (MVA)",
        "type": "text"
      },
      {
        "key": "hq_approval",
        "label": "HQ Approval",
        "type": "text"
      },
      {
        "key": "ht_application_no",
        "label": "HT Application No",
        "type": "text"
      },
      {
        "key": "date_applied",
        "label": "Date Applied",
        "type": "text"
      },
      {
        "key": "dev_charges_estimate",
        "label": "Dev Charges Estimate / Paid",
        "type": "text"
      },
      {
        "key": "sd_estimate",
        "label": "SD Estimate / Paid",
        "type": "text"
      },
      {
        "key": "agreement_made_on",
        "label": "Agreement Made On",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  },
  "DRAWING": {
    "SRDEE INSTRUCTIONS": [
      {
        "key": "sr_no",
        "label": "S.No",
        "type": "text"
      },
      {
        "key": "instruction",
        "label": "Sr.DEE Instruction",
        "type": "textarea",
        "required": true
      },
      {
        "key": "target_date",
        "label": "Target Date",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "DRAWINGS": [
      {
        "key": "drawing_no",
        "label": "Drawing No",
        "type": "text",
        "required": true
      },
      {
        "key": "description",
        "label": "Description / Drawing Name",
        "type": "textarea",
        "required": true
      },
      {
        "key": "section_location",
        "label": "Section / Location",
        "type": "text"
      },
      {
        "key": "contractor",
        "label": "Contractor / Agency",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Approval Status",
        "type": "select",
        "options": [
          "Pending",
          "Under Review",
          "Approved",
          "Returned"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  },
  "ESTIMATES": {
    "ESTIMATES": [
      {
        "key": "category",
        "label": "Estimate Category",
        "type": "select",
        "options": [
          "Detailed Estimates Position",
          "Proposals Position / Umbrella 2026-27",
          "Other Dept Proposals",
          "Tenders to be Floated",
          "Works to be Dropped"
        ],
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work / Proposal",
        "type": "textarea",
        "required": true
      },
      {
        "key": "estimated_cost",
        "label": "Estimated Cost",
        "type": "text"
      },
      {
        "key": "allocation",
        "label": "Allocation / Plan Head",
        "type": "text"
      },
      {
        "key": "stage",
        "label": "Current Stage",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Sanctioned",
          "Dropped"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  },
  "HT METER": {
    "SRDEE INSTRUCTIONS": [
      {
        "key": "sr_no",
        "label": "S.No",
        "type": "text"
      },
      {
        "key": "instruction",
        "label": "Sr.DEE Instruction",
        "type": "textarea",
        "required": true
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "NOV-2026": [
      {
        "key": "tss",
        "label": "TSS",
        "type": "text",
        "required": true
      },
      {
        "key": "cmd",
        "label": "CMD",
        "type": "text"
      },
      {
        "key": "rmd",
        "label": "RMD",
        "type": "text"
      },
      {
        "key": "consumption",
        "label": "Consumption (kWh / kVAh)",
        "type": "text"
      },
      {
        "key": "charges",
        "label": "Charges (Rs.)",
        "type": "text"
      },
      {
        "key": "tariff",
        "label": "Tariff",
        "type": "text"
      },
      {
        "key": "penalty_amount",
        "label": "Penalty Amount Paid",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "OCT-2026": [
      {
        "key": "tss",
        "label": "TSS",
        "type": "text",
        "required": true
      },
      {
        "key": "cmd",
        "label": "CMD",
        "type": "text"
      },
      {
        "key": "rmd",
        "label": "RMD",
        "type": "text"
      },
      {
        "key": "consumption",
        "label": "Consumption (kWh / kVAh)",
        "type": "text"
      },
      {
        "key": "charges",
        "label": "Charges (Rs.)",
        "type": "text"
      },
      {
        "key": "tariff",
        "label": "Tariff",
        "type": "text"
      },
      {
        "key": "penalty_amount",
        "label": "Penalty Amount Paid",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "SEP-2026": [
      {
        "key": "tss",
        "label": "TSS",
        "type": "text",
        "required": true
      },
      {
        "key": "cmd",
        "label": "CMD",
        "type": "text"
      },
      {
        "key": "rmd",
        "label": "RMD",
        "type": "text"
      },
      {
        "key": "consumption",
        "label": "Consumption (kWh / kVAh)",
        "type": "text"
      },
      {
        "key": "charges",
        "label": "Charges (Rs.)",
        "type": "text"
      },
      {
        "key": "tariff",
        "label": "Tariff",
        "type": "text"
      },
      {
        "key": "penalty_amount",
        "label": "Penalty Amount Paid",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "AUG-2026": [
      {
        "key": "tss",
        "label": "TSS",
        "type": "text",
        "required": true
      },
      {
        "key": "cmd",
        "label": "CMD",
        "type": "text"
      },
      {
        "key": "rmd",
        "label": "RMD",
        "type": "text"
      },
      {
        "key": "consumption",
        "label": "Consumption (kWh / kVAh)",
        "type": "text"
      },
      {
        "key": "charges",
        "label": "Charges (Rs.)",
        "type": "text"
      },
      {
        "key": "tariff",
        "label": "Tariff",
        "type": "text"
      },
      {
        "key": "penalty_amount",
        "label": "Penalty Amount Paid",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "JUL-2026": [
      {
        "key": "tss",
        "label": "TSS",
        "type": "text",
        "required": true
      },
      {
        "key": "cmd",
        "label": "CMD",
        "type": "text"
      },
      {
        "key": "rmd",
        "label": "RMD",
        "type": "text"
      },
      {
        "key": "consumption",
        "label": "Consumption (kWh / kVAh)",
        "type": "text"
      },
      {
        "key": "charges",
        "label": "Charges (Rs.)",
        "type": "text"
      },
      {
        "key": "tariff",
        "label": "Tariff",
        "type": "text"
      },
      {
        "key": "penalty_amount",
        "label": "Penalty Amount Paid",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  },
  "TENDERS": {
    "QUOTATIONS": [
      {
        "key": "quotation_no",
        "label": "Quotation No",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Description of Work / Supply",
        "type": "textarea",
        "required": true
      },
      {
        "key": "estimated_value",
        "label": "Estimated Value",
        "type": "text"
      },
      {
        "key": "closing_date",
        "label": "Closing Date",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "TENDERS 2026-27": [
      {
        "key": "portal",
        "label": "Portal (IREPS / GEM)",
        "type": "select",
        "options": [
          "IREPS",
          "GEM"
        ],
        "required": true
      },
      {
        "key": "tender_no",
        "label": "Tender No",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "tender_value",
        "label": "Tender Value",
        "type": "text"
      },
      {
        "key": "opening_date",
        "label": "Opening Date",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Stage / Status",
        "type": "select",
        "options": [
          "Floated",
          "Under Evaluation",
          "LOA Issued",
          "Discharged"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "LOA ISSUED IN 2026-27": [
      {
        "key": "loa_no",
        "label": "LOA No & Date",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor / Agency",
        "type": "text",
        "required": true
      },
      {
        "key": "loa_value",
        "label": "LOA Value",
        "type": "text"
      },
      {
        "key": "completion_period",
        "label": "Completion Period",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "TENDERS DISCHARGED": [
      {
        "key": "tender_no",
        "label": "Tender No",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "discharge_reason",
        "label": "Reason for Discharge",
        "type": "textarea",
        "required": true
      },
      {
        "key": "discharge_date",
        "label": "Discharge Date",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  },
  "WORKS": {
    "SRDEE INSTRUCTIONS": [
      {
        "key": "sr_no",
        "label": "S.No",
        "type": "text"
      },
      {
        "key": "instruction",
        "label": "Sr.DEE Instruction",
        "type": "textarea",
        "required": true
      },
      {
        "key": "target_date",
        "label": "Target Date",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Pending",
          "In Progress",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "RUNNING WORKS POSITION": [
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor",
        "type": "text"
      },
      {
        "key": "loa_value",
        "label": "LOA Value",
        "type": "text"
      },
      {
        "key": "physical_progress",
        "label": "Physical Progress (%)",
        "type": "text"
      },
      {
        "key": "financial_progress",
        "label": "Financial Progress (%)",
        "type": "text"
      },
      {
        "key": "tdc",
        "label": "Target Date of Completion (TDC)",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "In Progress",
          "Pending",
          "Completed",
          "On Hold"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "WORK PAID BILLS": [
      {
        "key": "bill_no",
        "label": "Bill No",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor",
        "type": "text"
      },
      {
        "key": "paid_amount",
        "label": "Paid Amount",
        "type": "text",
        "required": true
      },
      {
        "key": "paid_date",
        "label": "Paid Date",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "WORKS RUNNING BILLS": [
      {
        "key": "bill_no",
        "label": "CC / Running Bill No",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor",
        "type": "text"
      },
      {
        "key": "bill_amount",
        "label": "Bill Amount",
        "type": "text",
        "required": true
      },
      {
        "key": "stage",
        "label": "Stage",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "Long pending works": [
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor",
        "type": "text"
      },
      {
        "key": "pending_since",
        "label": "Pending Since",
        "type": "text"
      },
      {
        "key": "reason",
        "label": "Reason for Pendency",
        "type": "textarea",
        "required": true
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "DRM MONITORING WORKS": [
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "progress",
        "label": "Progress",
        "type": "text"
      },
      {
        "key": "tdc",
        "label": "TDC",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "In Progress",
          "Pending",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "SSE Wise Works position": [
      {
        "key": "sse_depot",
        "label": "SSE / Depot",
        "type": "text",
        "required": true
      },
      {
        "key": "work_name",
        "label": "Name of Work",
        "type": "textarea",
        "required": true
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "In Progress",
          "Pending",
          "Completed"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "Serrvice contracts": [
      {
        "key": "contract_name",
        "label": "Service Contract Name",
        "type": "textarea",
        "required": true
      },
      {
        "key": "contractor",
        "label": "Contractor / Agency",
        "type": "text"
      },
      {
        "key": "valid_upto",
        "label": "Valid Upto",
        "type": "text"
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "options": [
          "Active",
          "Expiring Soon",
          "Expired"
        ]
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "Depot availability": [
      {
        "key": "depot_name",
        "label": "Depot Name",
        "type": "text",
        "required": true
      },
      {
        "key": "availability_details",
        "label": "Availability Details",
        "type": "textarea",
        "required": true
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ],
    "Contract Summary": [
      {
        "key": "summary_item",
        "label": "Contract Summary Item",
        "type": "textarea",
        "required": true
      },
      {
        "key": "total_contracts",
        "label": "Total Contracts",
        "type": "text"
      },
      {
        "key": "active_value",
        "label": "Active Value",
        "type": "text"
      },
      {
        "key": "remarks",
        "label": "Remarks",
        "type": "textarea"
      }
    ]
  }
};
