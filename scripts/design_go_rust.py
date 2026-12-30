import html
from urllib.parse import urlparse


def escape(value):
    return html.escape(str(value), quote=True)


def render_list(values):
    return '<ul>' + ''.join(f'<li>{escape(value)}</li>' for value in values) + '</ul>'


def source_label(url):
    host = urlparse(url).netloc
    return host or url


def render_source_links(urls):
    if not urls:
        return ''
    links = ''.join(f'<a href="{escape(url)}">{escape(source_label(url))}</a>' for url in urls)
    return f'<div class="tool-sources">{links}</div>'


def render_profile_overview_card(record):
    return (
        f'<article class="tool-card" id="profile-{escape(record["id"])}">'
        '<div class="tool-card-head">'
        f'<h3><a href="{escape(record["guide_url"])}">{escape(record["title"])}</a></h3>'
        f'<p class="tool-static">{escape(record["group"])}</p>'
        '</div>'
        f'<p>{escape(record["summary"])}</p>'
        f'<p class="guide-shape">{escape(record["shape"])}</p>'
        '<p class="tool-limits">'
        f'<strong>Tradeoff:</strong> {escape(record["tradeoff"])}'
        '</p>'
        '<div class="tool-sources">'
        f'<a href="{escape(record["guide_url"])}">Curated profile</a>'
        f'<a href="{escape(record["markdown_url"])}">Markdown guide</a>'
        f'<a href="{escape(record["json_url"])}">JSON record</a>'
        '</div>'
        '</article>'
    )


def render_profile_fit(record):
    return (
        f'<div id="fit-{escape(record["id"])}">'
        f'<h3>{escape(record["title"])}</h3>'
        '<div class="fit-grid">'
        f'<div class="g-card fit-card"><h4>Choose when</h4>{render_list(record["choose_when"])}</div>'
        f'<div class="g-card fit-card"><h4>Avoid when</h4>{render_list(record["avoid_when"])}</div>'
        '</div>'
        '</div>'
    )


def render_profile_tools(record):
    cards = []
    for tool in record['tools']:
        cards.append(
            '<article class="tool-card">'
            '<div class="tool-card-head">'
            f'<h4>{escape(tool["job"])}</h4>'
            f'<p class="tool-static">{escape(tool["default"])}</p>'
            '</div>'
            f'<p>{escape(tool["reason"])}</p>'
            f'<p class="tool-limits"><strong>Limits:</strong> {escape(tool["limits"])}</p>'
            f'{render_source_links(tool.get("source_urls", []))}'
            '</article>'
        )
    return (
        f'<div id="tools-{escape(record["id"])}">'
        f'<h3>{escape(record["title"])} defaults</h3>'
        f'<p class="guide-caption">Full profile: <a href="{escape(record["guide_url"])}">{escape(record["guide_url"])}</a>.</p>'
        f'<div class="tool-groups">{"".join(cards)}</div>'
        '</div>'
    )


def render_profile_commands(record):
    generators = record['generators']
    freshness = record['research_freshness']
    core_checked = freshness.get('core_guidance_checked_on', record['reviewed'])
    gen_reviewed = generators['reviewed_on']
    profile_evidence = record['evidence_status']
    gen_evidence = generators['evidence_status']

    starting_blocks = []
    for point in generators['starting_points']:
        raw_commands = point.get('commands') or [detail['run'] for detail in point.get('command_details', [])]
        commands = '\n'.join(raw_commands)
        commands_html = f'<div class="cmd"><pre><code>{escape(commands)}</code></pre></div>' if commands else ''
        starting_blocks.append(
            '<article class="tool-card">'
            f'<h4>{escape(point["name"])}</h4>'
            f'<p>{escape(point["when"])}</p>'
            f'{commands_html}'
            '</article>'
        )

    verify_commands = '\n'.join(record.get('verification_commands', []))
    verify_html = f'<div class="cmd"><pre><code>{escape(verify_commands)}</code></pre></div>' if verify_commands else ''

    return (
        f'<div id="commands-{escape(record["id"])}">'
        f'<h3>{escape(record["title"])}</h3>'
        '<p class="guide-caption">'
        f'Original source review: <strong>{escape(record["reviewed"])}</strong>. '
        f'Core guidance rechecked: <strong>{escape(core_checked)}</strong>. '
        f'Profile evidence: {escape(profile_evidence)}. '
        f'Generator review: <strong>{escape(gen_reviewed)}</strong>. '
        f'Generator evidence: {escape(gen_evidence)}.'
        '</p>'
        '<h4>Starting commands</h4>'
        f'<div class="tool-groups">{"".join(starting_blocks)}</div>'
        '<h4>Verification commands</h4>'
        '<p class="guide-caption">Run these commands inside the configured project. Listed checks are instructions, not recorded passes.</p>'
        f'{verify_html}'
        '</div>'
    )


def render_profile_sources(record):
    source_items = ''.join(
        f'<a class="source" href="{escape(source["url"])}">'
        f'<span>{escape(source.get("title", source["url"]))}</span>'
        '<span aria-hidden="true">↗</span>'
        '</a>'
        for source in record.get('sources', [])
    )
    return (
        f'<div id="sources-{escape(record["id"])}">'
        f'<h3>{escape(record["title"])} sources</h3>'
        f'<div class="sources">{source_items}</div>'
        '</div>'
    )


def render_language_guide(route, language, title, description, lede, shape, profile_ids, records, write, shell):
    selected = [records[profile_id] for profile_id in profile_ids]
    slug = route.strip('/')
    navigation = [
        ('overview', 'Overview'),
        ('fit', 'Choose and avoid'),
        ('tools', 'Tool defaults'),
        ('commands', 'Starting and verification'),
        ('policy', 'Independence policy'),
        ('sources', 'Sources'),
    ]

    profile_actions = ''.join(
        f'<a class="btn-secondary" href="{escape(record["guide_url"])}">{escape(record["title"])}</a>'
        for record in selected
    )
    band = (
        '<div class="guide-band"><div class="guide-wrap">'
        '<nav aria-label="Breadcrumb"><ol class="crumbs">'
        '<li><a href="/">stack.menu</a></li><li aria-hidden="true">›</li>'
        '<li><a href="/library/#language-guides">Language stack guides</a></li><li aria-hidden="true">›</li>'
        f'<li aria-current="page">{escape(language)}</li>'
        '</ol></nav>'
        '<div class="guide-intro">'
        f'<h1 class="display">{escape(title)}</h1>'
        f'<p class="guide-lede">{escape(lede)}</p>'
        f'<p class="guide-shape">{escape(shape)}</p>'
        f'<p class="guide-note">Built directly from the maintained {escape(", ".join(profile_ids))} records in menu/ without duplicating source data.</p>'
        '</div>'
        '<div class="guide-actions">'
        f'<a class="btn-primary" href="/{escape(slug)}.md">Markdown guide .md</a>'
        f'{profile_actions}'
        '</div>'
        '</div></div>'
    )

    overview_section = (
        '<section class="guide-section" id="overview">'
        '<h2>Overview</h2>'
        f'<p>{escape(lede)}</p>'
        f'<div class="tool-groups">{"".join(render_profile_overview_card(r) for r in selected)}</div>'
        '</section>'
    )

    fit_section = (
        '<section class="guide-section" id="fit">'
        '<h2>Choose when and avoid when</h2>'
        f'{"".join(render_profile_fit(r) for r in selected)}'
        '</section>'
    )

    tools_section = (
        '<section class="guide-section" id="tools">'
        '<h2>Tool defaults, limits, and sources</h2>'
        f'<p class="guide-caption">Defaults are sourced directly from the maintained {escape(language)} records under menu/ so weekly refreshes keep this guide current.</p>'
        f'{"".join(render_profile_tools(r) for r in selected)}'
        '</section>'
    )

    commands_section = (
        '<section class="guide-section" id="commands">'
        '<h2>Starting and verification commands</h2>'
        f'{"".join(render_profile_commands(r) for r in selected)}'
        '</section>'
    )

    policy_section = (
        '<section class="guide-section" id="policy">'
        '<h2>Independence policy</h2>'
        '<div class="g-card guide-rows"><ul>'
        '<li>Defaults are open-source or self-hosted tools wherever a team can reasonably run them.</li>'
        '<li>Where self-hosting is not viable, such as payments, email relay, domain registration, rented servers, app store accounts and external sign-in, the guide explains how to choose a provider and names none.</li>'
        f'<li>No sponsor is active on <code>{escape(route)}</code>. Any future optional sponsor placement is clearly labeled <strong>Paid sponsor of stack.menu</strong> and never replaces a default or changes recommendations.</li>'
        '</ul></div>'
        '</section>'
    )

    sources_section = (
        '<section class="guide-section" id="sources">'
        '<h2>Sources</h2>'
        f'{"".join(render_profile_sources(r) for r in selected)}'
        '</section>'
    )

    nav = (
        '<nav class="guide-nav" aria-label="On this page"><p>On this page</p>'
        + ''.join(f'<a href="#{anchor}">{label}</a>' for anchor, label in navigation)
        + '</nav>'
    )

    body = (
        '<main id="main"><div class="stack-guide">'
        + band
        + '<div class="guide-wrap guide-layout">'
        + nav
        + '<div class="guide-body">'
        + overview_section
        + fit_section
        + tools_section
        + commands_section
        + policy_section
        + sources_section
        + '</div></div></div></main>'
    )

    props = shell(title, body, page='language-guide')
    props['description'] = description
    props['styles'] = ['/design/guide.css']
    write(f'{slug}/index.html', props)


def prepare_go(root, out, pages, records, write, shell):
    render_language_guide(
        route='/go/',
        language='Go',
        title='Go stack guide',
        description='Go stack guide covering HTTP services and CLI/TUI applications built from curated stack.menu records: fit lists, tool defaults with limits and sources, starting and verification commands, and review dates.',
        lede='Standalone Go guidance combining the curated Go service and Go CLI + TUI profiles: explicit standard-library foundations, single-binary deployment, tool limits, starting commands, and verification steps.',
        shape='net/http · pgx · sqlc · PostgreSQL · Cobra · Bubble Tea · GoReleaser',
        profile_ids=('go-service', 'go-cli'),
        records=records,
        write=write,
        shell=shell,
    )


def prepare_rust(root, out, pages, records, write, shell):
    render_language_guide(
        route='/rust/',
        language='Rust',
        title='Rust stack guide',
        description='Rust stack guide covering backend services and CLI/TUI applications built from curated stack.menu records: fit lists, tool defaults with limits and sources, starting and verification commands, and review dates.',
        lede='Standalone Rust guidance combining the curated Rust service and Rust CLI + TUI profiles: explicit resource control, Axum and Tokio services, Clap and Ratatui command-line tools, tool limits, starting commands, and verification steps.',
        shape='Axum · Tokio · SQLx · PostgreSQL · Clap · Ratatui · Cargo',
        profile_ids=('rust-service', 'rust-cli'),
        records=records,
        write=write,
        shell=shell,
    )
