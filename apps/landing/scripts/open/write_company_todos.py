#!/usr/bin/env python3
"""Keep owner evidence internal and export only the declared date and row count."""
import argparse, json, re
from pathlib import Path

PRIVATE_LANE = re.compile(r'\bR-1\b|お笑い|q-comedy-r1', re.I)
def strip_cell(value):
    return re.sub(r'[*`]', '', value).strip()


def project_rows(text):
    rows = []
    for match in re.finditer(r'^\| (\d{1,2}) \| ([^|]+?) \| ([^|]+?) \| ([^|]+?) \|[ \t]*$', text, re.M):
        number, todo, owner, evidence = match.groups()
        number = int(number)
        if not 1 <= number <= 30 or PRIVATE_LANE.search(match.group(0)):
            continue
        evidence_text = strip_cell(evidence)
        if number == 1 and evidence_text.startswith('GUARDS ACTIVE'):
            blocker = 'Guard controls active; quantitative saving and measured output not yet proven, not marked DONE'
        elif number == 30 and evidence_text.startswith('GUARDS ACTIVE'):
            blocker = 'Known budget guard; exact saved percentage unavailable, not failure of guard'
        else:
            blocker = f'Priority {number}: no DONE proof'
        rows.append(dict(
            priority=number,
            owner=strip_cell(owner),
            action=strip_cell(todo)[:500],
            quantity_goal=f'Accepted proof in public COMPANY_TODO.md priority {number}',
            done_criteria='Only evidence-backed DONE; preparation/draft/tests are not outcomes.',
            last_evidence_public=evidence_text[:500],
            blocker_public=blocker,
        ))
    expected = [i for i in range(1, max(r['priority'] for r in rows) + 1) if i != 15]
    if not rows or [r['priority'] for r in rows] != expected:
        raise SystemExit('Original 1-based order must not be renumbered')
    return rows


def projection_source(text, rows):
    declared = re.search(r'^Updated: ([0-9]{4}-[0-9]{2}-[0-9]{2}) \(([^)]+)\)', text, re.M)
    if not declared:
        raise SystemExit('COMPANY_TODO.md is missing Updated: YYYY-MM-DD (timezone)')
    return {'rows': len(rows), 'declared_updated': declared.group(1)}


def replace_evidence(text, priority, owner, evidence):
    """Replace one evidence cell only when the caller is that row's owner."""
    priority = int(priority)
    if not 1 <= priority <= 30 or priority == 15:
        raise SystemExit('priority is outside the public company TODO')
    if not owner or not evidence or len(evidence) > 500:
        raise SystemExit('evidence must be one non-empty public cell of at most 500 characters')
    pattern = re.compile(
        r'^(\| ' + str(priority) + r' \| [^|]+? \| )([^|]+?)( \| )([^|]+?)( \|[ \t]*)$',
        re.M,
    )
    match = pattern.search(text)
    if not match:
        raise SystemExit(f'priority {priority} is missing')
    if strip_cell(match.group(2)) != owner:
        raise SystemExit('owner mismatch; refusing to write another owner row')
    updated = text[:match.start()] + f'{match.group(1)}{match.group(2)}{match.group(3)}{evidence}{match.group(5)}' + text[match.end():]
    if [r['priority'] for r in project_rows(text)] != [r['priority'] for r in project_rows(updated)]:
        raise SystemExit('row order changed')
    if [r['owner'] for r in project_rows(text)] != [r['owner'] for r in project_rows(updated)]:
        raise SystemExit('row owner changed')
    return updated


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('repository', type=Path)
    args = parser.parse_args()
    root = args.repository.resolve()
    text = (root / 'COMPANY_TODO.md').read_text(encoding='utf-8')
    rows = project_rows(text)
    summary = projection_source(text, rows)
    sidecar = root / 'apps/landing/public/open/company-todo.json'
    sidecar.write_text(json.dumps(summary, indent=1) + '\n', encoding='utf-8')
    print(json.dumps(summary))


if __name__ == '__main__':
    main()
