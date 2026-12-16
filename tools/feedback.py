"""Merge manually redacted feedback by ID. Only write inside private/."""
import csv
import re
from pathlib import Path
from collections import defaultdict

root = Path(__file__).resolve().parents[1]
templates = root / "docs/templates"
private = root / "private"
source = private / "feedback.csv"
target = private / "decisions.csv"
categories = {"기능","UI/UX","성능","이해도","보안","신뢰성","접근성","오류","기타"}

def read(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.reader(f))

def records(path, template):
    header = read(templates / template)[0]
    first, *rows = read(path)
    if first != header:
        raise SystemExit("열 이름과 순서를 양식에 맞춰 주세요.")
    result = {}
    for index, row in enumerate(rows, 2):
        if not row:
            continue
        if len(row)!=len(header) or not re.fullmatch(r"F[0-9]+",row[0]) or row[0] in result:
            raise SystemExit(f"{index}행 열 개수나 피드백 ID를 확인하세요.")
        if any(v.lstrip().startswith(("=","+","-","@")) for v in row):
            raise SystemExit(f"{index}행 수식으로 해석될 수 있는 값 앞에 작은따옴표를 추가하세요.")
        if not re.fullmatch(r"FT-[A-F0-9]{8}",row[1]) or not row[2] or not row[3] or row[4] not in categories or not row[5]:
            raise SystemExit(f"{index}행 코드, 버전, 원문, 분류, 그룹을 확인하세요.")
        result[row[0]]=dict(zip(header,row))
    return result

def main():
    if not source.exists():
        raise SystemExit("익명화한 private/feedback.csv가 필요합니다.")
    template="improvement_decision_table.csv"
    header=read(templates / template)[0]
    previous=records(target,template) if target.exists() else {}
    incoming=records(source,"feedback_import_template.csv")
    for key,row in incoming.items():
        base={field:row[field] for field in header[:6]}
        if key in previous and any(previous[key][k]!=v for k,v in base.items()):
            raise SystemExit("기존 ID와 내용이 다릅니다. 원문을 보존하고 충돌을 먼저 검토하세요.")
        previous.setdefault(key,base)
    groups=defaultdict(set)
    for row in previous.values():
        groups[row["평가 버전"],row["문제 그룹"]].add(row["익명 참여자 코드"])
    pending=target.with_suffix(".tmp")
    with pending.open("w",encoding="utf-8-sig",newline="") as f:
        writer=csv.DictWriter(f,fieldnames=header)
        writer.writeheader()
        for row in previous.values():
            row["발생 빈도"]=len(groups[row["평가 버전"],row["문제 그룹"]])
            writer.writerow(row)
    pending.replace(target)
    print("처리한 피드백 수",len(previous))

if __name__=="__main__":
    main()
