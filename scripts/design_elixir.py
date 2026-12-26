"""Standalone Elixir stack guide built from existing profile and elixir.menu snapshots."""
import html


def escape(value):
    return html.escape(str(value), quote=True)


def render_sources(sources):
    if not sources:
        return ''
    links = []
    for item in sources:
        if isinstance(item, (list, tuple)) and len(item) >= 2:
            label, url = item[0], item[1]
        elif isinstance(item, dict):
            label, url = item.get('title', item['url']), item['url']
        else:
            label, url = str(item), str(item)
        links.append(f'<a href="{escape(url)}">{escape(label)}</a>')
    return '<div class="tool-sources">' + ''.join(links) + '</div>'


def render_list(values):
    return '<ul>' + ''.join(f'<li>{escape(value)}</li>' for value in values) + '</ul>'


def render_app_types(app_types):
    cards = []
    for entry in app_types['types']:
        start_text = entry['start']
        if entry.get('start_note'):
            start_text += f" ({entry['start_note']})"
        command_html = ''
        if entry.get('command'):
            command_html = f'<p><strong>Starting command:</strong> <code>{escape(entry["command"])}</code></p>'
        cards.append(
            f'<article class="tool-card" id="{escape(entry["id"])}">'
            f'<div class="tool-card-head">'
            f'<h3>{escape(entry["name"])} (<code>{escape(entry["id"])}</code>)</h3>'
            f'<p class="tool-static">{escape(start_text)}</p>'
            f'</div>'
            f'<p>{escape(entry["short"])}</p>'
            f'{command_html}'
            f'<p>{escape(entry["explanation"])}</p>'
            f'<p class="tool-limits"><strong>Limits:</strong> {escape(entry["boundary"])}</p>'
            f'{render_sources(entry.get("sources", []))}'
            f'</article>'
        )

    decisions = ''.join(
        f'<li><strong>{escape(d["title"])}:</strong> {escape(d["body"])}</li>'
        for d in app_types.get('decisions', [])
    )
    agent_steps = ''.join(
        f'<li><strong>{escape(s["title"])}:</strong> {escape(s["body"])}</li>'
        for s in app_types.get('agent_steps', [])
    )
    shared_checks = app_types.get('shared_checks') or {}
    shared_checks_html = ''
    if shared_checks:
        shared_checks_html = (
            f'<h3>{escape(shared_checks["title"])}</h3>'
            f'<p>{escape(shared_checks["body"])}</p>'
            f'{render_sources(shared_checks.get("sources", []))}'
        )
    guidance = app_types.get('agent_guidance') or {}
    guidance_html = ''
    if guidance:
        guidance_html = (
            f'<h3>{escape(guidance["title"])}</h3>'
            f'<p>{escape(guidance["body"])}</p>'
            f'<div class="tool-sources"><a href="{escape(guidance["url"])}">{escape(guidance["label"])}</a></div>'
        )

    return (
        '<section class="guide-section" id="application-paths">'
        '<h2>Application paths</h2>'
        f'<p class="guide-caption">Snapshot reviewed: <strong>{escape(app_types["reviewed"])}</strong>. {escape(app_types["status"])}</p>'
        f'<div class="tool-groups">{"".join(cards)}</div>'
        f'<h3>Key starting decisions</h3><div class="g-card guide-rows"><ul>{decisions}</ul></div>'
        f'<h3>Agent workflow</h3><div class="g-card guide-steps"><ol>{agent_steps}</ol></div>'
        f'{shared_checks_html}'
        f'{guidance_html}'
        '</section>'
    )


def render_stack(stack):
    groups_html = []
    for group in stack['groups']:
        items_html = []
        for item in group['items']:
            items_html.append(
                f'<article class="tool-card" id="stack-{escape(item["id"])}">'
                f'<div class="tool-card-head">'
                f'<h4>{escape(item["job"])}: {escape(item["tool"])}</h4>'
                f'<p class="tool-static">{escape(item["stage"])}</p>'
                f'</div>'
                f'<p>{escape(item["summary"])}</p>'
                f'<p>{escape(item["why"])}</p>'
                f'<p class="tool-limits"><strong>Limits:</strong> {escape(item["boundary"])}</p>'
                f'<p class="tool-limits"><strong>Next:</strong> {escape(item["next"])}</p>'
                f'{render_sources(item.get("sources", []))}'
                f'</article>'
            )
        groups_html.append(
            f'<div id="group-{escape(group["id"])}">'
            f'<h3>{escape(group["title"])}</h3>'
            f'<p class="guide-caption">{escape(group["description"])}</p>'
            f'<div class="tool-groups">{"".join(items_html)}</div>'
            f'</div>'
        )

    return (
        '<section class="guide-section" id="foundation-stack">'
        '<h2>Foundation Phoenix web stack</h2>'
        f'<p class="guide-caption">Snapshot reviewed: <strong>{escape(stack["reviewed"])}</strong>. Scope: {escape(stack["scope"])}.</p>'
        f'<p>{escape(stack["principle"])} {escape(stack["status"])}</p>'
        f'{"".join(groups_html)}'
        '</section>'
    )


def render_runtime(runtime):
    groups_html = []
    for group in runtime['groups']:
        items_html = []
        for item in group['items']:
            items_html.append(
                f'<article class="tool-card" id="{escape(item["id"])}">'
                f'<div class="tool-card-head">'
                f'<h4>{escape(item["job"])}: {escape(item["tool"])}</h4>'
                f'</div>'
                f'<p><strong>Use when:</strong> {escape(item["when"])}</p>'
                f'<p class="tool-limits"><strong>Limits:</strong> {escape(item["boundary"])}</p>'
                f'{render_sources(item.get("sources", []))}'
                f'</article>'
            )
        groups_html.append(
            f'<div id="{escape(group["id"])}">'
            f'<h3>{escape(group["title"])}</h3>'
            f'<div class="tool-groups">{"".join(items_html)}</div>'
            f'</div>'
        )

    notes_html = []
    for note in runtime.get('notes', []):
        notes_html.append(
            f'<li><strong>{escape(note["title"])}:</strong> {escape(note["body"])}'
            f'{render_sources(note.get("sources", []))}</li>'
        )

    return (
        '<section class="guide-section" id="runtime">'
        f'<h2>{escape(runtime["title"])}</h2>'
        f'<p class="guide-caption">Snapshot reviewed: <strong>{escape(runtime["reviewed"])}</strong>. {escape(runtime["status"])}</p>'
        f'<p>{escape(runtime["intro"])}</p>'
        f'{"".join(groups_html)}'
        f'<h3>Runtime notes</h3><div class="g-card guide-rows"><ul>{"".join(notes_html)}</ul></div>'
        '</section>'
    )


def render_optional(optional):
    groups_html = []
    for group in optional['groups']:
        items_html = []
        for item in group['items']:
            setup_html = ''
            if item.get('setup'):
                setup_html = f'<pre><code>{escape(item["setup"])}</code></pre>'
            check_html = ''
            if item.get('check'):
                check_html = f'<p class="tool-limits"><strong>Check:</strong> {escape(item["check"])}</p>'
            items_html.append(
                f'<article class="tool-card" id="{escape(item["id"])}">'
                f'<div class="tool-card-head">'
                f'<h4>{escape(item["job"])}: {escape(item["tool"])}</h4>'
                f'</div>'
                f'<p><strong>Use when:</strong> {escape(item["when"])}</p>'
                f'<p><strong>Usage:</strong> {escape(item["use"])}</p>'
                f'<p class="tool-limits"><strong>Limits:</strong> {escape(item["boundary"])}</p>'
                f'{setup_html}'
                f'{check_html}'
                f'{render_sources(item.get("sources", []))}'
                f'</article>'
            )
        groups_html.append(
            f'<div id="{escape(group["id"])}">'
            f'<h3>{escape(group["title"])}</h3>'
            f'<div class="tool-groups">{"".join(items_html)}</div>'
            f'</div>'
        )

    specialist_html = ''
    tracks = optional.get('specialist_tracks', [])
    if tracks:
        track_items = ''.join(
            f'<li><strong>{escape(track["tool"])}</strong> ({escape(track["job"])}): '
            f'<a href="{escape(track["url"])}">{escape(track["url"])}</a></li>'
            for track in tracks
        )
        specialist_html = f'<h3>Specialist tracks</h3><div class="g-card guide-rows"><ul>{track_items}</ul></div>'

    return (
        '<section class="guide-section" id="optional-libraries">'
        '<h2>Optional libraries by requirement</h2>'
        f'<p class="guide-caption">Snapshot reviewed: <strong>{escape(optional["reviewed"])}</strong>. {escape(optional["status"])}</p>'
        f'<p>{escape(optional["instruction"])}</p>'
        f'{"".join(groups_html)}'
        f'{specialist_html}'
        '</section>'
    )


def prepare(root, out, pages, records, write, shell):
    elixir = records['elixir-phoenix-liveview']
    ref = elixir['extended_reference']
    app_types = ref['app-types']
    stack = ref['stack']
    runtime = ref['runtime']
    optional = ref['optional']

    navigation = [
        ('overview', 'Overview'),
        ('application-paths', 'Application paths'),
        ('foundation-stack', 'Foundation web stack'),
        ('runtime', 'OTP and performance'),
        ('optional-libraries', 'Optional libraries'),
        ('verification', 'Starting commands'),
        ('policy', 'Policy and attribution'),
    ]

    band = (
        '<div class="guide-band"><div class="guide-wrap">'
        '<nav aria-label="Breadcrumb"><ol class="crumbs">'
        '<li><a href="/">stack.menu</a></li><li aria-hidden="true">›</li>'
        '<li>Language stack guides</li><li aria-hidden="true">›</li>'
        '<li aria-current="page">Elixir</li>'
        '</ol></nav>'
        '<div class="guide-intro">'
        '<h1 class="display">Elixir stack guide</h1>'
        f'<p class="guide-lede">{escape(elixir["summary"])}</p>'
        '<p class="guide-shape">Phoenix · LiveView · Ecto · PostgreSQL · OTP</p>'
        '<p class="guide-note">Built directly from the maintained elixir-phoenix-liveview profile and dated elixir.menu snapshots. This guide does not replace elixir.menu.</p>'
        '</div>'
        '<div class="guide-actions">'
        '<a class="btn-primary" href="/stacks/elixir-phoenix-liveview/">Curated Phoenix + LiveView profile</a>'
        '<a class="btn-secondary" href="/elixir.md">Markdown guide .md</a>'
        '<a class="file-link" href="https://elixir.menu/">elixir.menu source</a>'
        '</div>'
        '</div></div>'
    )

    overview = (
        '<section class="guide-section" id="overview">'
        '<h2>Overview</h2>'
        f'<p>{escape(elixir["summary"])}</p>'
        '<div class="fit-grid">'
        f'<div class="g-card fit-card"><h3>Choose when</h3>{render_list(elixir["choose_when"])}</div>'
        f'<div class="g-card fit-card"><h3>Avoid when</h3>{render_list(elixir["avoid_when"])}</div>'
        '</div>'
        '<p>For generator steps, migration contracts, and structured JSON output, see the '
        '<a href="/stacks/elixir-phoenix-liveview/">Phoenix + LiveView curated profile</a>.</p>'
        '</section>'
    )

    verification_commands = '\n'.join([
        'mix format',
        'mix format --check-formatted',
        'mix compile --warnings-as-errors',
        'mix test',
        'mix phx.server',
    ])
    verification = (
        '<section class="guide-section" id="verification">'
        '<h2>Quick verification commands for a new Phoenix project</h2>'
        '<p class="guide-caption">These are starting commands for a new Phoenix project, not production-ready checks or benchmarked claims. Run them after configuring dependencies and the local database.</p>'
        f'<div class="cmd"><pre><code>{escape(verification_commands)}</code></pre></div>'
        '</section>'
    )

    policy = (
        '<section class="guide-section" id="policy">'
        '<h2>Recommendation policy and attribution</h2>'
        '<div class="g-card guide-rows"><ul>'
        '<li>Defaults are open-source or self-hosted tools wherever a team can reasonably run them.</li>'
        '<li>Where self-hosting is not viable, such as payments, email relay and domain registration, any pick is unpaid.</li>'
        '<li>No sponsor is active on <code>/elixir/</code>. Any future optional sponsor placement is clearly labeled <strong>Paid sponsor of stack.menu</strong> and never replaces a default or changes recommendations.</li>'
        '</ul></div>'
        '<h3>Snapshot provenance and Apache 2.0 attribution</h3>'
        '<p>Snapshot sections on this page are imported from <a href="https://elixir.menu/">https://elixir.menu/</a> without duplicating their JSON data into a second source. Original review dates are preserved per dataset: '
        f'application paths ({escape(app_types["reviewed"])}), foundation web stack ({escape(stack["reviewed"])}), '
        f'OTP and performance ({escape(runtime["reviewed"])}), and optional libraries ({escape(optional["reviewed"])}).</p>'
        '<div class="sources">'
        '<a class="source" href="/menu-assets/elixir-LICENSE.txt"><span>Apache 2.0 license (elixir-LICENSE.txt)</span><span aria-hidden="true">↗</span></a>'
        '<a class="source" href="/menu-assets/elixir-NOTICE.txt"><span>Attribution notice (elixir-NOTICE.txt)</span><span aria-hidden="true">↗</span></a>'
        '</div>'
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
        + overview
        + render_app_types(app_types)
        + render_stack(stack)
        + render_runtime(runtime)
        + render_optional(optional)
        + verification
        + policy
        + '</div></div></div></main>'
    )

    props = shell('Elixir stack guide', body, page='language-guide')
    props['description'] = (
        'Elixir application paths, Phoenix web stack defaults, OTP concurrency and performance guidance, '
        'and optional libraries built from dated elixir.menu snapshots.'
    )
    props['styles'] = ['/design/guide.css']
    write('elixir/index.html', props)
