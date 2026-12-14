import json
import os
import sqlite3
import zipfile
import xml.etree.ElementTree as ET

UPLOAD_DIR = r"C:\Users\ksome\.gemini\antigravity\brain\1e36de6b-1b96-4a95-bb5a-15592f34f6fb\.user_uploaded"
DB_PATH = r"C:\Users\ksome\Desktop\scr trds\data\trdsc.db"

FILES = {
    "BUDGET": os.path.join(UPLOAD_DIR, "media_1797261526295_c1c0dc50.xlsx"),
    "CMD POSITION": os.path.join(UPLOAD_DIR, "media_1797261526295_3e5cd32f.xlsx"),
    "DRAWING": os.path.join(UPLOAD_DIR, "media_1797261526295_c10acf1f.xlsx"),
    "ESTIMATES": os.path.join(UPLOAD_DIR, "media_1797261526297_92af0c70.xlsx"),
    "HT METER": os.path.join(UPLOAD_DIR, "media_1797261526297_c93c9960.xlsx"),
    "TENDERS": os.path.join(UPLOAD_DIR, "media_1797261526297_fbc9bf98.xlsx"),
    "WORKS": os.path.join(UPLOAD_DIR, "media_1797261526295_26fea32d.xlsx"),
}

NS = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def col_to_idx(col_str):
    idx = 0
    for ch in col_str:
        if ch.isalpha():
            idx = idx * 26 + (ord(ch.upper()) - ord('A') + 1)
    return idx - 1


def read_xlsx_sheets(path):
    with zipfile.ZipFile(path, "r") as z:
        shared_strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall("main:si", NS):
                texts = [t.text or "" for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")]
                shared_strings.append("".join(texts))

        wb_root = ET.fromstring(z.read("xl/workbook.xml"))
        rels_root = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rid_to_target = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels_root}

        sheets = []
        for sheet_el in wb_root.findall(".//main:sheet", NS):
            name = sheet_el.attrib["name"]
            rid = sheet_el.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = rid_to_target[rid]
            if not target.startswith("xl/"):
                target = "xl/" + target.lstrip("/")
            if target not in z.namelist():
                continue
            s_root = ET.fromstring(z.read(target))
            rows = []
            for row_el in s_root.findall(".//main:sheetData/main:row", NS):
                row_dict = {}
                max_col = -1
                for c in row_el.findall("main:c", NS):
                    ref = c.attrib.get("r", "")
                    col_idx = col_to_idx("".join(ch for ch in ref if ch.isalpha()))
                    t = c.attrib.get("t", "")
                    v_el = c.find("main:v", NS)
                    is_el = c.find("main:is", NS)
                    val = ""
                    if t == "s" and v_el is not None and v_el.text is not None:
                        val = shared_strings[int(v_el.text)]
                    elif t == "inlineStr" and is_el is not None:
                        val = "".join(x.text or "" for x in is_el.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"))
                    elif v_el is not None and v_el.text is not None:
                        val = v_el.text
                    row_dict[col_idx] = " ".join(str(val).split())
                    if col_idx > max_col:
                        max_col = col_idx
                if max_col >= 0:
                    row_list = [row_dict.get(i, "") for i in range(max_col + 1)]
                    if any(x != "" for x in row_list):
                        rows.append(row_list)
            sheets.append((name, rows))
        return sheets


def is_header_row(r):
    first = (r[0] if r else "").upper()
    non_empty = [c for c in r if c]
    if len(non_empty) < 3:
        return False
    return first in ("S.NO", "S.NO.", "SL.NO", "NO.", "NO", "SNO", "DEMAND", "PB 26-27", "DIV SL.NO.") or (
        "S.NO" in first or "SL.NO" in first
    )


def main():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("DELETE FROM office_section_items")

    insert_sql = """
        INSERT INTO office_section_items (
            section_name, depot_code, subsection, employee_id, employee_name, designation, email,
            submission_date, work_title, work_description, field_1, field_2, field_3, field_4, field_5,
            status, priority, due_date, remarks, extra_json
        ) VALUES (?, '', ?, '', '', '', '', '', ?, ?, ?, ?, ?, ?, ?, ?, 'Normal', '', ?, ?)
    """

    total = 0
    for section_name, path in FILES.items():
        if not os.path.exists(path):
            continue
        sheets = read_xlsx_sheets(path)
        sec_count = 0
        for sheet_name, rows in sheets:
            if not rows:
                continue
            headers = None
            sub_category = ""
            for r in rows:
                non_empty = [c for c in r if c]
                if not non_empty:
                    continue
                first = (r[0] if r else "").strip()
                first_low = first.lower()

                # Skip total/summary rows
                if first_low.startswith("total") or first_low == "grand total":
                    continue

                # Detect header row
                if is_header_row(r):
                    headers = [h.strip() or f"Col {i+1}" for i, h in enumerate(r)]
                    continue

                # Detect sub-category banner row (1-2 non-empty cells, text, before or between tables)
                if len(non_empty) <= 2 and not first.replace(".", "").isdigit() and len(non_empty[0]) > 3:
                    sub_category = non_empty[0]
                    continue

                if headers is None:
                    # Fallback: use first row with >= 3 cells as header
                    if len(non_empty) >= 3:
                        headers = [h.strip() or f"Col {i+1}" for i, h in enumerate(r)]
                    continue

                if len(non_empty) < 2:
                    continue

                extra = {}
                if sub_category:
                    extra["SUB CATEGORY"] = sub_category
                for i, h in enumerate(headers):
                    val = r[i] if i < len(r) else ""
                    if val != "":
                        extra[h] = val

                title = next((c for c in r[1:4] if c and not c.replace(".", "").isdigit()), non_empty[0])
                desc = " | ".join(f"{k}: {v}" for k, v in list(extra.items())[:5])
                status = extra.get("STATUS") or extra.get("Status") or extra.get("REMARKS / STATUS") or extra.get("Present status") or ""
                remarks = extra.get("REMARKS") or extra.get("Remarks") or extra.get("Remark") or ""
                f1 = non_empty[0] if len(non_empty) > 0 else ""
                f2 = non_empty[1] if len(non_empty) > 1 else ""
                f3 = non_empty[2] if len(non_empty) > 2 else ""
                f4 = non_empty[3] if len(non_empty) > 3 else ""
                f5 = non_empty[4] if len(non_empty) > 4 else ""

                cur.execute(insert_sql, (
                    section_name, sheet_name, title[:200], desc[:500],
                    f1[:120], f2[:120], f3[:120], f4[:120], f5[:120],
                    status[:60], remarks[:300], json.dumps(extra)
                ))
                sec_count += 1
                total += 1
        print(f"{section_name}: imported {sec_count} rows")

    conn.commit()
    conn.close()
    print(f"Total imported: {total} rows")


if __name__ == "__main__":
    main()
