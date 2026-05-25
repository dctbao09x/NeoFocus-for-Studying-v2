import re
from pathlib import Path
root = Path('src').resolve()
files = {p.relative_to(root).as_posix(): p for p in root.rglob('*') if p.suffix in {'.ts', '.tsx'}}
imports = {}
import_re = re.compile(r"^\s*import\s+(?:[^'\"]+from\s+)?['\"](.+?)['\"]")
for name, path in files.items():
    imports[name] = []
    text = path.read_text(encoding='utf-8')
    for line in text.splitlines():
        m = import_re.match(line)
        if not m:
            continue
        imp = m.group(1)
        if imp.startswith('.'):
            imp_path = (path.parent / imp).resolve()
            for ext in ['.tsx', '.ts', '.jsx', '.js']:
                cand = (imp_path.with_suffix('') if imp_path.suffix else Path(str(imp_path) + ext)).resolve()
                if cand.exists() and root in cand.parents or cand == root:
                    imports[name].append(cand.relative_to(root).as_posix())
                    break
            else:
                if imp_path.is_dir():
                    for base in ['index.ts', 'index.tsx']:
                        cand = (imp_path / base).resolve()
                        if cand.exists() and root in cand.parents or cand == root:
                            imports[name].append(cand.relative_to(root).as_posix())
                            break
        elif imp.startswith('src/'):
            imp_path = (Path.cwd() / imp).resolve()
            if imp_path.exists() and root in imp_path.parents or imp_path == root:
                imports[name].append(imp_path.relative_to(root).as_posix())
start = 'main.tsx'
reachable = set()
stack = [start]
while stack:
    cur = stack.pop()
    if cur in reachable:
        continue
    reachable.add(cur)
    stack.extend(imports.get(cur, []))
unused = sorted(f for f in files if f not in reachable)
print('reachable count', len(reachable))
print('unused count', len(unused))
for u in unused:
    print(u)
