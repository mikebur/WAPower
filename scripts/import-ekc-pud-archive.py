"""Build the static EKC archive from an extracted capture. See docs/ekc-pud-archive.md."""
from hashlib import sha256
from html import unescape
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import json
import re
import sys

import mistune
import pikepdf
import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]).resolve()
BASE = '/ekc-pud-archive'
PUBLIC = ROOT / 'public' / BASE[1:]
MANIFEST = json.loads((SOURCE / 'manifest.json').read_text(encoding='utf8'))
GROUPS = [
    ('Core campaign & overview', [
        ('', 'Home'), ('campaign', 'Campaign info'), ('endorsements', 'Endorsements'),
        ('events', 'Events'), ('calendar', 'Calendar'), ('resources', 'Resources'),
    ]),
    ('Why a PUD? PSE analysis', [
        ('pse-is-a-bad-deal', 'PSE is a bad deal'), ('pse-reliability', 'PSE reliability'),
        ('puds-are-owned-by-customers', 'PUDs are owned by customers'),
        ('home/not-easy-going-green', 'It’s not easy going green'),
        ('ekc-pud-will-be-accountable-to-you__trashed/a-pud-answers-to-you', 'A PUD answers to you'),
        ('ekc-pud-will-be-accountable-to-you__trashed/pse-history', 'PSE history'),
    ]),
    ('FAQs & governance', [
        ('faqs', 'FAQs (2022)'), ('faq', 'FAQ (2020)'),
        ('faqs/about-public-utility-commissioners', 'About public utility commissioners (2022)'),
        ('about-public-utility-commissioners', 'About public utility commissioners (2020)'),
    ]),
    ('Petitions, volunteering & campaign operations', [
        ('sign-the-petition', 'Sign the petition'), ('sign-the-petition-electronically', 'Sign electronically'),
        ('how-to-help', 'How to help'), ('volunteer', 'Volunteer'), ('donate', 'Donate'),
        ('subscribe-to-newsletter', 'Subscribe to newsletter'), ('privacy-policy', 'Privacy policy'),
        ('looking-for-something', 'Looking for something?'),
    ]),
]
DOCS = {
    'Yes-to-EKC-Presentation-long-version1': 'Campaign presentation (December 2021)',
    'Yes-to-EKC-Presentation-long-version': 'Campaign presentation (January 2022)',
    'Yes-to-EKC-Presentation-long-version-1.29.22': 'Campaign presentation (January 29, 2022)',
    'Intro-letter-to-electeds': 'Introduction to elected officials',
    'Supporter-Toolkit-campaign-timeline': 'Supporter toolkit: campaign timeline',
    'Supporter-Toolkit-one-pager-for-web': 'Supporter toolkit: campaign overview',
    'Supporter-Toolkit-talking-points': 'Supporter toolkit: talking points',
    'Comments-on-PSE-All-Source-RFP-UE-210220': 'Comments on PSE’s all-source RFP (UE-210220)',
    'NWEC-Comments-PSE-DRAFT-CEIP-11-12-21': 'NW Energy Coalition comments on PSE’s draft clean energy plan',
    'Yes-to-East-King-County-PUD-Petition-2022': '2022 petition for one signer',
    'Yes-to-East-King-County-PUD-Petition-2022-multi-signature': '2022 petition for multiple signers',
    'Online-Signature-FAQs': 'Online signature FAQs',
}


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def save(path, value):
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')


def path_key(url):
    u = urlsplit(url)
    if u.scheme not in ('http', 'https') or u.netloc.lower() not in ('ekc-pud.org', 'www.ekc-pud.org'):
        return None
    return unquote(u.path).removeprefix('/index.php/').strip('/').lower()


def slug(key):
    if key.endswith('about-public-utility-commissioners'):
        return 'commissioners-' + ('2022' if key.startswith('faqs/') else '2020')
    return key.split('/')[-1] or 'home'


def read(name):
    path = (SOURCE / name).resolve()
    check(path.is_relative_to(SOURCE), 'Unexpected source path')
    return path.read_bytes()


def metadata(row):
    original = row['original_url']
    stamp = row['timestamp']
    check(path_key(original) is not None and re.fullmatch(r'\d{14}', stamp), 'Invalid capture URL')
    snapshot = 'https://web.archive.org/web/' + stamp + '/' + original
    check(row['wayback_url'] == snapshot and row['status'] == 'ok', original)
    raw = read(row.get('pdf_file') or row['html_file'])
    check(len(raw) == row['bytes'] and sha256(raw).hexdigest() == row['sha256'], original)
    return dict(original=original, captured=row['capture_utc'], snapshot=snapshot, sha256=row['sha256'])


pages = {path_key(r['original_url']): r for r in MANIFEST['pages']}
pdfs = {path_key(r['original_url']): r for r in MANIFEST['pdfs']}
gaps = [path_key(u) for u in MANIFEST['missing_linked_pages']]
check((len(pages), len(pdfs), len(gaps)) == (24, 12, 6), 'Unexpected archive inventory')
check(set(pages) == {k for _, group in GROUPS for k, _ in group}, 'Page paths changed')
check(all(gaps) and not set(gaps).intersection(pages), 'Check coverage gaps')
targets = {k: BASE + '/' + slug(k) for k in pages}
for key, row in pdfs.items():
    name = row['filename']
    check(re.fullmatch(r'[\w.-]+\.pdf', name) and key.endswith('/' + name.lower()), name)
    targets[key] = BASE + '/pdfs/' + name

markdown = mistune.create_markdown(renderer='ast')
tags = {'paragraph': 'p', 'strong': 'strong', 'emphasis': 'em', 'list_item': 'li',
        'block_quote': 'blockquote', 'linebreak': 'br', 'thematic_break': 'hr'}


def clean(text):
    return unescape(text).replace('\u2014', ' – ').replace('\u00ad', '')


def blocks(nodes, origin, anchors, heading=False):
    # Output an allowlist of text and structural tokens, never source HTML.
    result = []
    for node in nodes:
        kind = node['type']
        attrs = node.get('attrs', {})
        if kind in ('blank_line', 'image'):
            continue
        if kind == 'text':
            result.append(clean(node['raw']))
            continue
        inner = blocks(node.get('children', []), origin, anchors, heading or kind == 'heading')
        item = {}
        if kind == 'link':
            url = attrs['url']
            key = path_key(urljoin(origin, url))
            if not inner:
                continue
            if key in targets and not url.startswith('#'):
                tag = 'a'
                item['href'] = targets[key]
            elif url in anchors and not heading:
                tag = 'a'
                item['href'] = anchors[url]
            elif key is not None and not heading and not url.startswith('#'):
                tag = 'missing'
            else:
                result.extend(inner)
                continue
        elif kind == 'list':
            tag = 'ol' if attrs['ordered'] else 'ul'
        elif kind == 'heading':
            tag = 'h' + str(min(4, max(2, attrs['level'])))
            for child in node['children']:
                if child['type'] == 'link' and child['attrs']['url'] in anchors:
                    item['id'] = anchors[child['attrs']['url']].split('#')[-1]
        elif kind == 'block_text':
            result.extend(inner)
            continue
        else:
            tag = tags[kind]
        if inner or tag in ('br', 'hr'):
            result.append(dict(tag=tag, content=inner, **item))
    return result


def flatten(items):
    return ''.join(x if isinstance(x, str) else flatten(x['content']) + (
        ' ' if x['tag'] not in ('a', 'strong', 'em', 'missing') else '') for x in items)


def reading_copy(row):
    raw = read(row['pdf_file'])
    dest = PUBLIC / 'pdfs' / row['filename']
    dest.parent.mkdir(exist_ok=True, parents=True)
    changed = False
    with pikepdf.open(SOURCE / row['pdf_file']) as pdf:
        # Preserve page streams and remove active annotations and document scripts.
        for obj, keys in [(pdf.Root, ['/Names', '/OpenAction', '/AA', '/AcroForm'])] + [
                (page.obj, ['/Annots', '/AA']) for page in pdf.pages]:
            for key in keys:
                if key in obj:
                    del obj[key]
                    changed = True
        if changed:
            pdf.save(dest, deterministic_id=True)
        else:
            dest.write_bytes(raw)
    with pikepdf.open(dest) as pdf:
        for obj in pdf.objects:
            if isinstance(obj, pikepdf.Dictionary):
                check(str(obj.get('/S')) not in ('/URI', '/JavaScript', '/Launch', '/SubmitForm', '/GoToR'),
                      'Unexpected PDF action in ' + dest.name)
    check(dest.stat().st_size < 25 * 1024**2, 'Oversize PDF')
    texts = []
    with pdfium.PdfDocument(raw) as before, pdfium.PdfDocument(dest) as after:
        check(len(before) == len(after), dest.name)
        for i in range(len(after)):
            a, b = before[i], after[i]
            check(a.render().to_pil().tobytes() == b.render().to_pil().tobytes(),
                  'Rendered page changed in ' + dest.name)
            texts.append(b.get_textpage().get_text_bounded())
    return dict(size=dest.stat().st_size, count=len(texts), sanitized=changed,
                downloadSha256=sha256(dest.read_bytes()).hexdigest()), clean(' '.join(texts))


def main():
    entries, docs, search = [], [], {}
    for group, pairs in GROUPS:
        for key, title in pairs:
            row = pages[key]
            meta = metadata(row)
            body = read(row['markdown_file']).decode('utf-8-sig').split('\n', 6)
            check(row['wayback_url'] in body[4], key)
            nodes = markdown(body[6])
            anchors = {c['attrs']['url']: targets[key] + '#question-' + str(i)
                       for i, n in enumerate(nodes) if n['type'] == 'heading'
                       for c in n['children'] if c['type'] == 'link' and c['attrs']['url'].startswith('/')}
            content = blocks(nodes, row['original_url'], anchors)
            save(ROOT / 'data' / 'ekc-pages' / (slug(key) + '.json'), content)
            search[slug(key)] = ' '.join(flatten(content).split())
            entries.append(dict(**meta, slug=slug(key), title=title, group=group, words=row['word_count']))
    for key, row in pdfs.items():
        meta = metadata(row)
        file = row['filename']
        info, text = reading_copy(row)
        search[file] = ' '.join(text.split())
        docs.append(dict(**meta, **info, file=file, title=DOCS[Path(file).stem]))
    save(PUBLIC / 'search.json', search)
    save(ROOT / 'data' / 'ekc-archive.json', dict(pages=entries, documents=docs, missing=gaps))
    print(len(entries), 'pages,', len(docs), 'PDFs,', sum(d['count'] for d in docs), 'PDF pages,',
          sum(d['sanitized'] for d in docs), 'PDFs with actions removed')


if __name__ == '__main__':
    main()
