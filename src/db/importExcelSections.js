'use strict';

const { createDatabase } = require('./index');

const EXCEL_RECORDS = [
  // CMD POSITION (from CMD DATA)
  { section: 'CMD POSITION', depot: 'MQR', title: 'MQR CMD Enhancement (10.00 -> 12.00 MVA)', f1: 'MQR', f2: '10.00', f3: '12.00', f4: 'OFF LINE', f5: 'Pending with EE KPTCL', status: 'Pending', remarks: 'Letter forwarded to KPTCL on 01.10.2026' },
  { section: 'CMD POSITION', depot: 'ALER', title: 'ALER CMD Enhancement (19.50 -> 22.00 MVA)', f1: 'ALER', f2: '19.50', f3: '22.00', f4: 'HT53559068', f5: 'Under finance concurrence', status: 'In Progress', remarks: 'Estimate for CT replacement received on 07.11.2026' },
  { section: 'CMD POSITION', depot: 'VKB', title: 'VKB CMD Enhancement (20.00 -> 21.00 MVA)', f1: 'VKB', f2: '20.00', f3: '21.00', f4: 'HT26659467', f5: 'Agreement finalised 06.11.2026', status: 'In Progress', remarks: 'Waiting for release order' },
  { section: 'CMD POSITION', depot: 'SNF', title: 'SNF CMD Enhancement (21.50 -> 23.00 MVA)', f1: 'SNF', f2: '21.50', f3: '23.00', f4: 'HT10659067', f5: 'SD estimate under finance concurrence', status: 'In Progress', remarks: 'Dev charges paid 08.06.2026' },
  { section: 'CMD POSITION', depot: 'TDU', title: 'TDU CMD Enhancement (12.50 -> 16.50 MVA)', f1: 'TDU', f2: '12.50', f3: '16.50', f4: 'HT27062437', f5: 'Under finance concurrence', status: 'In Progress', remarks: 'Dev charges estimate received 12.11.2026' },
  { section: 'CMD POSITION', depot: 'BKL', title: 'BKL CMD Enhancement (17.00 -> 20.00 MVA)', f1: 'BKL', f2: '17.00', f3: '20.00', f4: 'NPNC-900101894', f5: 'Agreement 14.08.2026', status: 'Completed', remarks: 'CMD enhancement done on 14.08.2026' },
  { section: 'CMD POSITION', depot: 'DKJ', title: 'DKJ CMD Enhancement (19.00 -> 21.00 MVA)', f1: 'DKJ', f2: '19.00', f3: '21.00', f4: 'NPNC-900101898', f5: 'Agreement 11.09.2026', status: 'Completed', remarks: 'CMD enhancement done on 11.09.2026' },
  { section: 'CMD POSITION', depot: 'BDCR', title: 'BDCR CMD Enhancement (14.50 -> 17.00 MVA)', f1: 'BDCR', f2: '14.50', f3: '17.00', f4: 'NPNC-900101899', f5: 'Agreement 13.07.2026', status: 'Completed', remarks: 'CMD enhancement done on 13.07.2026' },
  { section: 'CMD POSITION', depot: 'KZJ', title: 'KZJ CMD Enhancement (17.00 -> 20.00 MVA)', f1: 'KZJ', f2: '17.00', f3: '20.00', f4: 'NPNC-900101901', f5: 'Agreement 14.10.2026', status: 'Completed', remarks: 'CMD enhancement done on 14.10.2026' },
  { section: 'CMD POSITION', depot: 'RDM', title: 'RDM CMD Enhancement (17.00 -> 20.00 MVA)', f1: 'RDM', f2: '17.00', f3: '20.00', f4: 'NPNC-900101908', f5: 'Agreement 13.10.2026', status: 'Completed', remarks: 'CMD enhancement done on 13.10.2026' },

  // ESTIMATES (from ESTIMATES sheet)
  { section: 'ESTIMATES', depot: 'MLY', title: 'Moulali HB Colony New R&D lines', f1: 'Moulali HB Colony New R&D lines', f2: 'Operating', f3: '—', f4: 'Under vetting', f5: 'Detailed Estimate', status: 'In Progress', remarks: 'Under vetting' },
  { section: 'ESTIMATES', depot: 'VKB', title: 'KOHIR Additional Loop lines', f1: 'KOHIR Additional Loop lines', f2: 'Operating', f3: '—', f4: 'Under vetting', f5: 'Detailed Estimate', status: 'In Progress', remarks: 'Under vetting' },
  { section: 'ESTIMATES', depot: 'BDCR', title: 'Aswapuram Additional loop lines incl SSP', f1: 'Aswapuram Additional loop lines incl SSP', f2: 'Operating', f3: '—', f4: 'Under preparation', f5: 'ESP not available', status: 'Pending', remarks: 'Engg advised to prepare estimate based on Rough Sketch' },
  { section: 'ESTIMATES', depot: 'KZJ', title: 'ABS Works: BPQ-KZJ Staggering of OHE Masts', f1: 'BPQ-KZJ Staggering of OHE Masts', f2: 'S&T/Projects', f3: '—', f4: 'Prepared', f5: 'ABS Works', status: 'Completed', remarks: 'Prepared' },
  { section: 'ESTIMATES', depot: 'SNF', title: 'Umbrella 26-27: NICCO Contact Wire Replacement (SNF & MLY)', f1: 'NICCO Contact Wire Replacement (55 TKM)', f2: 'RRSK', f3: '100000', f4: 'IRPSM ID yet to be generated', f5: 'With PFA', status: 'Pending', remarks: 'Umbrella 2026-27 Proposal' },
  { section: 'ESTIMATES', depot: 'ALER', title: 'Umbrella 26-27: NICCO Contact Wire Replacement (ALER & KZJ)', f1: 'NICCO Contact Wire Replacement (25 TKM)', f2: 'RRSK', f3: '45000', f4: 'IRPSM ID yet to be generated', f5: 'With PFA', status: 'Pending', remarks: 'Umbrella 2026-27 Proposal' },

  // HT METER (from NOV-2026 sheet)
  { section: 'HT METER', depot: 'BKL', title: 'NOV-2026 HT Energy — BKL TSS', f1: 'NOV-2026 / BKL', f2: '20000', f3: '20800', f4: '7142428', f5: '49627317 (Penalty: 400000)', status: 'Completed', remarks: 'Tariff 500/1000/5.05' },
  { section: 'HT METER', depot: 'DKJ', title: 'NOV-2026 HT Energy — DKJ TSS', f1: 'NOV-2026 / DKJ', f2: '21000', f3: '19920', f4: '6152000', f5: '43917710 (Penalty: 0)', status: 'Completed', remarks: 'Tariff 500/5.05' },
  { section: 'HT METER', depot: 'KZJ', title: 'NOV-2026 HT Energy — KZJ TSS', f1: 'NOV-2026 / KZJ', f2: '20000', f3: '17040', f4: '6296100', f5: '42986370 (Penalty: 0)', status: 'Completed', remarks: 'Tariff 500/5.05' },
  { section: 'HT METER', depot: 'RDM', title: 'NOV-2026 HT Energy — RDM TSS', f1: 'NOV-2026 / RDM', f2: '20000', f3: '18180', f4: '5728200', f5: '40463598 (Penalty: 0)', status: 'Completed', remarks: 'Tariff 500/5.05' },
  { section: 'HT METER', depot: 'SNF', title: 'NOV-2026 HT Energy — SNF TSS', f1: 'NOV-2026 / SNF', f2: '21500', f3: '23592', f4: '7052400', f5: '51239579 (Penalty: 1046000)', status: 'Completed', remarks: 'Tariff 500/1000/5.05' },
  { section: 'HT METER', depot: 'VKB', title: 'NOV-2026 HT Energy — VKB TSS', f1: 'NOV-2026 / VKB', f2: '20000', f3: '18506.4', f4: '5456000', f5: '38787414 (Penalty: 0)', status: 'Completed', remarks: 'Revised bill received on 09-12-26' },
  { section: 'HT METER', depot: 'ALER', title: 'NOV-2026 HT Energy — ALER TSS', f1: 'NOV-2026 / ALER', f2: '19500', f3: '22079.2', f4: '6002000', f5: '44881759 (Penalty: 1289600)', status: 'Completed', remarks: 'Tariff 500/1000/5.05' },

  // DRAWING (from DRAWINGS sheet)
  { section: 'DRAWING', depot: 'RDM', title: '2x25 KV GPS Drawing BPQ-RDM section', f1: '2x25 KV GPS Drawing BPQ-RDM section', f2: 'BPQ-RDM', f3: 'CEE/PROJECTS', f4: 'Returned with remarks', f5: 'Returned with remarks', status: 'Pending', remarks: 'Returned with remarks' },
  { section: 'DRAWING', depot: 'DKJ', title: '2x25 KV Sectioning Drawing KMT-MTMI section', f1: '2x25 KV Sectioning Drawing KMT-MTMI section', f2: 'KMT-MTMI', f3: 'CEE/PROJECTS', f4: 'Returned with remarks', f5: 'Returned with remarks', status: 'Pending', remarks: 'Returned with remarks' },
  { section: 'DRAWING', depot: 'SKZR', title: 'SRUR Wiring and Sectioning Drgs', f1: 'SRUR Wiring and Sectioning Drgs', f2: 'SRUR YARD', f3: 'NANI', f4: 'Approved', f5: 'Approved', status: 'Completed', remarks: 'Approved' },
  { section: 'DRAWING', depot: 'MLY', title: '2x25 KV LOP 234-235KM (PGDP-BG)', f1: '2x25 KV LOP 234-235KM', f2: 'PGDP-BG', f3: 'RVNL', f4: 'HQ reply not yet received', f5: 'Pending HQ', status: 'In Progress', remarks: 'HQ reply not yet received' },

  // BUDGET (from BUDGET WORKS & BUDGET REVENUE)
  { section: 'BUDGET', depot: 'KZJ', title: 'PH 3600 CAP — PB 289', f1: 'PB 289 (CAP)', f2: '1797', f3: '1797', f4: '1880.00', f5: '-83.00', status: 'In Progress', remarks: 'PH 3600 CAP Works BG Detail' },
  { section: 'BUDGET', depot: 'KZJ', title: 'PH 3600 CAP — PB 290', f1: 'PB 290 (CAP)', f2: '34767', f3: '219571', f4: '192847.00', f5: '26724.00', status: 'In Progress', remarks: 'PH 3600 CAP Works BG Detail' },
  { section: 'BUDGET', depot: 'KZJ', title: 'PH 3600 RRSK — PB 290', f1: 'PB 290 (RRSK)', f2: '96848', f3: '192658', f4: '150080.00', f5: '42578.00', status: 'In Progress', remarks: 'PH 3600 RRSK Works BG Detail' },
  { section: 'BUDGET', depot: 'KZJ', title: 'PU-32 Revenue — Demand 7 (410-32)', f1: 'Demand 7 / 410-32', f2: '43800', f3: '27582', f4: '49779', f5: '-22197', status: 'In Progress', remarks: 'PU-32 Budget Grant' },

  // TENDERS (from TENDERS 2026-27)
  { section: 'TENDERS', depot: 'VKB', title: 'C-E29-TRD-01-2026-27 (Common Loops KZJ-WD)', f1: 'C-E29-TRD-01-2026-27', f2: '29-04-2026 / 22-05-2026', f3: '3,35,81,978.00', f4: '53314571.95', f5: 'M/s SRI SAI ENTERPRISES-HYDERABAD (Finalised)', status: 'Completed', remarks: 'LOA issued 07.07.2026' },
  { section: 'TENDERS', depot: 'MLY', title: 'C-E29-TRD-02-2026-27 (PSI Up-gradation SC Div)', f1: 'C-E29-TRD-02-2026-27', f2: '13-05-2026 / 05-06-2026', f3: '4,39,20,213.16', f4: '57735364.37', f5: 'M/s NANI ELECTRO TECHNICS PVT LTD-MEDAK (Finalised)', status: 'Completed', remarks: 'LOA issued 27.06.2026' },
  { section: 'TENDERS', depot: 'ALER', title: 'C-E29-TRD-10-2026-27 (Contact Wire KZJ-WD Ph-II)', f1: 'C-E29-TRD-10-2026-27', f2: '01-06-2026 / 24-06-2026', f3: '1,76,63,054.20', f4: '23986427.59', f5: 'M/s KANTA INCORPORATION-KANPURNAGAR (Finalised)', status: 'Completed', remarks: 'LOA issued 18.08.2026' },

  // WORKS (from RUNNING WORKS POSITION)
  { section: 'WORKS', depot: 'DKJ', title: 'Replacement of AL cat wire with Cu-Cd cat wire', f1: 'C/E.29/TRD/06/2021-22', f2: 'RRSK-3600 / 2021-22', f3: 'M/s ASHOK ELECTRICAL', f4: 'SSE/TRD/DKJ', f5: '93,77,937.62 / DOC 31/07/2025', status: 'In Progress', remarks: 'Balance Qty' },
  { section: 'WORKS', depot: 'SEM', title: 'OHE & SSP for M/s Sree Cements at Sulehalli', f1: 'C/E.29/TRD/09/2021-22', f2: 'Deposit / 2021-22', f3: 'M/s RR DURA FABS PVT LTD', f4: 'SSE/TRD/SEM', f5: '7,85,08,709.68 / DOC 30/10/2026', status: 'In Progress', remarks: 'Deposit work' },
  { section: 'WORKS', depot: 'RDM', title: 'OHE for SCCL Private Siding at Manchiryal', f1: 'C/E.29/TRD/16/2021-22', f2: 'Deposit / 2021-22', f3: 'M/s TRIMURTHI HITECH CO', f4: 'SSE/TRD/RDM', f5: '16,73,43,559.22 / DOC 31/12/2026', status: 'In Progress', remarks: 'Running work' }
];

function importExcelSections() {
  const db = createDatabase();
  const ins = db.prepare(`
    INSERT INTO office_section_items (
      section_name, depot_code, employee_id, employee_name, designation, email,
      submission_date, work_title, work_description,
      field_1, field_2, field_3, field_4, field_5,
      status, priority, due_date, remarks
    ) VALUES (?, ?, 'EMP-0001', 'TRDADMIN', 'Admin', 'hello@gmail.com', date('now'), ?, ?, ?, ?, ?, ?, ?, ?, 'Normal', date('now', '+30 days'), ?)
  `);

  let inserted = 0;
  for (const r of EXCEL_RECORDS) {
    const exists = db.prepare('SELECT id FROM office_section_items WHERE section_name = ? AND work_title = ?').get(r.section, r.title);
    if (!exists) {
      ins.run(r.section, r.depot, r.title, r.title, r.f1, r.f2, r.f3, r.f4, r.f5, r.status, r.remarks);
      inserted++;
    }
  }
  console.log(`Imported ${inserted} Excel section records.`);
  db.close();
}

if (require.main === module) {
  importExcelSections();
}

module.exports = { importExcelSections };
