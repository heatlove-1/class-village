"""src/ 와 test/ 의 조각을 묶어 install/Index.html(실제 설치용)과 index.html(체험판)을 만든다.
사용: python3 build.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
read = lambda p: (ROOT / p).read_text(encoding='utf-8')
script = lambda t: '<script>\n' + t.replace('</script', '<\\/script') + '\n</script>\n'


def module(name, find, put, var):
    """3D를 못 쓰는 기기에서도 나머지 화면은 열리도록 감싼다"""
    code = read(f'src/{name}.js')
    assert find in code, name
    return script('try{\n' + code.replace(find, put, 1) + '\n}catch(e){window.' + var + '=null}')


def guide():
    """docs/설치 안내.md 를 화면에 넣을 수 있게 바꾼다. 문서 하나만 고치면 앱 안의 안내도 함께 바뀐다"""
    esc = lambda t: t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    def inline(t):
        t = re.sub(r'`([^`]+)`', r'<code>\1</code>', esc(t.replace('\\', '')))
        t = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', t)
        return re.sub(r'\[([^\]]+)\]\((https://[^)]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', t)
    out, kind, rows = [], '', 0
    def close():
        nonlocal kind
        if kind: out.append({'ol': '</ol>', 'ul': '</ul>', 'table': '</tbody></table>'}[kind])
        kind = ''
    for line in read('docs/설치 안내.md').splitlines():
        m = re.match(r'(#+) (.*)', line)
        li = re.match(r'(?:(\d+)\.|[-*])\s+(?:\[[ x]\] )?(.*)', line)
        if m:
            close(); n = len(m[1]); out.append(f'<h{n}>{inline(m[2])}</h{n}>')
        elif li:
            want = 'ol' if li[1] else 'ul'
            if kind != want: close(); out.append(f'<{want}>'); kind = want
            out.append(f'<li>{inline(li[2])}</li>')
        elif line.startswith('|'):
            cells = [inline(c.strip()) for c in line.strip('|').split('|')]
            if all(re.fullmatch(r':?-+:?', c) for c in cells): continue
            if kind != 'table': close(); out.append('<table class="sheet"><thead><tr>' + ''.join(f'<th>{c}</th>' for c in cells) + '</tr></thead><tbody>'); kind = 'table'
            else: out.append('<tr>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>')
        elif line.strip():
            close(); out.append(f'<p>{inline(line)}</p>')
    close()
    return '<template id="guide">' + ''.join(out) + '</template>\n'


def page(title, meta='', bar='', pre=''):
    three = re.sub(r"^console\.warn\('Scripts [^']*'\)", 'void 0', read('src/three.js').lstrip())
    return ('<!DOCTYPE html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'<title>{title}</title>\n{meta}<style>\n' + read('src/style.css') + read('src/font.css') + '\n</style>\n</head>\n<body>\n' + bar
            + guide() + '<div id="wait"></div>\n<div id="world"></div>\n<main id="app"></main>\n<dialog></dialog>\n<div id="stick" aria-hidden="true"><i></i></div>\n<div id="pop"><div id="bell" role="status" aria-live="polite"></div><div id="got" role="status" aria-live="polite"></div></div>\n<div id="sheet" role="dialog" aria-label="미리 보기"></div>\n<div id="toast" role="status" aria-live="polite"></div>\n'
            + (script(pre) if pre else '') + script(three)
            + module('char', 'var CH=', 'window.CH=', 'CH') + module('extra', 'const CHX = ', 'window.CHX = ', 'CHX')
            + module('build', 'const Build = ', 'window.Build = ', 'Build') + module('walk', 'const Walk = ', 'window.Walk = ', 'Walk') + module('guide', 'const Guide = ', 'window.Guide = ', 'Guide') + module('learn', 'const Learn = ', 'window.Learn = ', 'Learn') + module('pet', 'const Pet = ', 'window.Pet = ', 'Pet') + module('room', 'const Room = ', 'window.Room = ', 'Room') + module('village', 'const Village = ', 'window.Village = ', 'Village')
            + script(read('src/qrcode.js')) + script(read('src/app.js')) + '</body>\n</html>\n')


(ROOT / 'install/Index.html').write_text(page('우리 반 마을'), encoding='utf-8')
(ROOT / 'index.html').write_text(page(
    '우리 반 마을 체험판',
    '<meta name="description" content="학급 코인으로 움직이는 교실, 우리 반 마을 체험판">\n',
    read('test/bar.html'), '\n'.join(read(p) for p in ('test/fake.js', 'install/Code.gs', 'test/demo.js'))), encoding='utf-8')
print('완료')
