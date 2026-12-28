from html.parser import HTMLParser
import importlib
from pathlib import Path

LANGUAGE_GUIDES = (
    {
        'route': '/blood/',
        'title': 'Blood programming language stack guide',
        'summary': 'Early pre-alpha systems language with compile-time ownership checks, typed effects, property-based testing, and finite model checking.',
        'description': 'Pre-alpha overview of the Blood programming language: ownership checks, typed effects, verification, standard library packages, editor workflow, and comparison with Go, Rust, and Elixir.',
        'maturity': 'pre-alpha',
        'production_ready': False,
        'source': 'src/design/blood.html',
        'builder': None,
    },
    {
        'route': '/elixir/',
        'title': 'Elixir stack guide',
        'summary': 'Application paths, Phoenix web stack defaults, OTP concurrency and performance guidance, and optional libraries from dated elixir.menu snapshots.',
        'description': 'Elixir application paths, Phoenix web stack defaults, OTP concurrency and performance guidance, and optional libraries built from dated elixir.menu snapshots.',
        'maturity': None,
        'production_ready': True,
        'source': None,
        'builder': 'design_elixir:prepare',
    },
    {
        'route': '/go/',
        'title': 'Go stack guide',
        'summary': 'Curated Go service and CLI + TUI profiles covering net/http, pgx, sqlc, Cobra, Bubble Tea, GoReleaser, tool limits, starting commands, and checks.',
        'description': 'Go stack guide covering HTTP services and CLI/TUI applications built from curated stack.menu records: fit lists, tool defaults with limits and sources, starting and verification commands, and review dates.',
        'maturity': None,
        'production_ready': True,
        'source': None,
        'builder': 'design_go_rust:prepare_go',
    },
    {
        'route': '/laravel-go/',
        'title': 'Laravel for Go stack guide',
        'summary': 'Beta full-stack Laravel framework built on net/http with PostgreSQL and Inertia defaults, background work limits, porting notes, and curated guide comparisons.',
        'description': 'Beta overview of Laravel for Go: net/http foundation, installation prerequisites, PostgreSQL and Inertia defaults, background work limits, porting notes, and comparison with curated stack.menu guides.',
        'maturity': 'beta',
        'production_ready': True,
        'source': 'src/design/laravel-go.html',
        'builder': None,
    },
    {
        'route': '/laravel-rust/',
        'title': 'Laravel for Rust stack guide',
        'summary': 'Beta full-stack Laravel framework built on Axum and Tokio with PostgreSQL and Inertia defaults, porting notes, and curated guide comparisons.',
        'description': 'Beta overview of Laravel for Rust: Axum and Tokio foundation, installation prerequisites, PostgreSQL and Inertia defaults, porting notes, and comparison with curated stack.menu guides.',
        'maturity': 'beta',
        'production_ready': True,
        'source': 'src/design/laravel-rust.html',
        'builder': None,
    },
    {
        'route': '/one/',
        'title': 'One framework stack guide',
        'summary': 'Alpha cross-platform React framework running on its own engine for native apps and web, with per-platform maturity status and upgrade notes.',
        'description': 'Alpha overview of the One framework (onestack.dev): architecture, per-platform maturity status, platform support, quick start, upgrade notes, and comparison with curated stack.menu profiles.',
        'maturity': 'alpha',
        'production_ready': False,
        'source': 'src/design/one.html',
        'builder': None,
    },
    {
        'route': '/rust/',
        'title': 'Rust stack guide',
        'summary': 'Curated Rust service and CLI + TUI profiles covering Axum, Tokio, SQLx, Clap, Ratatui, Cargo, tool limits, starting commands, and checks.',
        'description': 'Rust stack guide covering backend services and CLI/TUI applications built from curated stack.menu records: fit lists, tool defaults with limits and sources, starting and verification commands, and review dates.',
        'maturity': None,
        'production_ready': True,
        'source': None,
        'builder': 'design_go_rust:prepare_rust',
    },
)


def guide_slug(guide):
    return guide['route'].strip('/')


def guide_markdown_path(guide):
    return f'/{guide_slug(guide)}.md'


def guide_maturity_label(guide):
    maturity = guide.get('maturity')
    if not maturity:
        return None
    if not guide.get('production_ready', True):
        return f'{maturity} · not for production'
    return maturity


def build_language_guides(root, out, pages, records, write, shell, guides=LANGUAGE_GUIDES):
    for guide in guides:
        builder_spec = guide.get('builder')
        source_path = guide.get('source')
        if builder_spec:
            module_name, func_name = builder_spec.split(':', 1)
            builder = getattr(importlib.import_module(module_name), func_name)
            builder(root, out, pages, records, write, shell)
        elif source_path:
            body = (root / source_path).read_text()
            props = shell(guide['title'], body, page='language-guide')
            props['description'] = guide['description']
            write(f'{guide_slug(guide)}/index.html', props)
        else:
            raise ValueError(f"Language guide {guide['route']} must define source or builder")


def format_llms_language_guides(guides=LANGUAGE_GUIDES):
    return '\n'.join(
        f"- [{guide['title']}]({guide['route']}): {guide['summary']} Markdown: [{guide_slug(guide)}.md]({guide_markdown_path(guide)})"
        for guide in guides
    )


class BodyPageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.page_kind = None

    def handle_starttag(self, tag, attrs):
        if tag == 'body' and self.page_kind is None:
            self.page_kind = dict(attrs).get('data-page')


def extract_body_page_kind(html_text):
    parser = BodyPageParser()
    parser.feed(html_text)
    return parser.page_kind


def validate_built_guides(dist, guides=LANGUAGE_GUIDES):
    dist_path = Path(dist)
    errors = []
    registered_routes = set()
    for guide in guides:
        route = guide['route']
        if route in registered_routes:
            errors.append(f'Duplicate language guide route in registry: {route}')
        registered_routes.add(route)

    built_routes = set()
    for page in sorted(dist_path.rglob('*.html')):
        if page.name == '404.html':
            continue
        if extract_body_page_kind(page.read_text()) != 'language-guide':
            continue
        relative = page.relative_to(dist_path).as_posix()
        route = '/' if relative == 'index.html' else '/' + relative.removesuffix('/index.html').removesuffix('.html') + '/'
        built_routes.add(route)

    for route in sorted(built_routes - registered_routes):
        errors.append(f'Unregistered language-guide page in dist: {route}')

    for guide in guides:
        slug = guide_slug(guide)
        route = guide['route']
        html_file = dist_path / slug / 'index.html'
        if not html_file.is_file():
            errors.append(f'Missing HTML for registered language guide {route}: {html_file}')
        elif route not in built_routes:
            errors.append(f'Registered language guide {route} lacks data-page="language-guide": {html_file}')
        for md_file in (dist_path / f'{slug}.md', dist_path / 'agent-content' / f'{slug}.md'):
            if not md_file.is_file() or not md_file.read_text().strip():
                errors.append(f'Missing Markdown for registered language guide {route}: {md_file}')

    if errors:
        raise ValueError('\n'.join(errors))
