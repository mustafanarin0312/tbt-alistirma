"""python -m pip install pypdf && python scripts/roster.py [PDF directory]"""
import json
import re
import sys
from pathlib import Path
from pypdf import PdfReader

folder = Path(sys.argv[1]) if len(sys.argv)>1 else Path.home() / "Downloads"
files = ["Ant 2","Ant-4","Beden Eğitimi ve Spor Öğretmenliği","İşletme Yönetimi",
         "Matematik","Rekreasyon","Siyaset Bilimi ve Kamu Yönetimi",
         "Sivil Havacılık Kabin Hizmetleri","Türk Dili ve Edebiyatı"]
codes = {"Antrenörlük Eğitimi":"ae",files[2]:"be",files[3]:"iy",files[4]:"mt",
         files[5]:"rk","Siyaset Bilimi ve Kamu":"sb",files[7]:"sh",files[8]:"td",
         "Yerel Yönetimler":"yy"}
records = {}
for filename in files:
    pages = PdfReader(folder / (filename+".pdf")).pages
    lines = [" ".join(line.split()) for page in pages
             for line in page.extract_text(extraction_mode="layout").splitlines() if line.strip()]
    count = 0
    for i,line in enumerate(lines):
        row = re.match(r"^(\d+) (\d{9}) (.+?) (\d) .+? / (.+?) (?:Birinci|İkinci) ", line)
        if not row:
            continue
        idx,no,name,grade,department = row.groups()
        if department == "Siyaset Bilimi ve Kamu":
            extra = lines[i+1].removesuffix("Yönetimi Öğretim").strip()
            if extra:
                name += " " + extra
        code = codes[department.removesuffix(" (İÖ)")]
        count += 1
        if int(idx)!=count or no in records:
            raise ValueError(filename)
        records[no] = [no,name,grade,code]
    if f"TOPLAM {count}" not in lines:
        raise ValueError(f"{filename} ({count})")
Path(".private").mkdir(exist_ok=True)
Path(".private/students.json").write_text(json.dumps(list(records.values()),ensure_ascii=False),encoding="utf8")
print(len(records))
