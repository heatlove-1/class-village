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


def page(title, meta='', bar='', pre=''):
    three = re.sub(r"^console\.warn\('Scripts [^']*'\)", 'void 0', read('src/three.js').lstrip())
    return ('<!DOCTYPE html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'<title>{title}</title>\n{meta}<style>\n' + read('src/style.css') + read('src/font.css') + '\n</style>\n</head>\n<body>\n' + bar
            + '<div class="wait"></div>\n<div id="world"></div>\n<main id="app"></main>\n<dialog></dialog>\n<div id="stick" aria-hidden="true"><i></i></div>\n<div id="bell" role="status" aria-live="polite"></div>\n<div id="sheet" role="dialog" aria-label="용돈 기입장 미리 보기"></div>\n<div id="toast" role="status" aria-live="polite"></div>\n'
            + (script(pre) if pre else '') + script(three)
            + module('char', 'var CH=', 'window.CH=', 'CH') + module('extra', 'const CHX = ', 'window.CHX = ', 'CHX')
            + module('build', 'const Build = ', 'window.Build = ', 'Build') + module('walk', 'const Walk = ', 'window.Walk = ', 'Walk') + module('guide', 'const Guide = ', 'window.Guide = ', 'Guide') + module('room', 'const Room = ', 'window.Room = ', 'Room') + module('village', 'const Village = ', 'window.Village = ', 'Village')
            + script(read('src/qrcode.js')) + script(read('src/app.js')) + '</body>\n</html>\n')


(ROOT / 'install/Index.html').write_text(page('우리 반 마을'), encoding='utf-8')
(ROOT / 'index.html').write_text(page(
    '우리 반 마을 체험판',
    '<meta name="description" content="학급 코인으로 움직이는 교실, 우리 반 마을 체험판">\n',
    read('test/bar.html'), '\n'.join(read(p) for p in ('test/fake.js', 'install/Code.gs', 'test/demo.js'))), encoding='utf-8')
print('완료')
