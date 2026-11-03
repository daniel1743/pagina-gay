export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#080d1c" />
    <title>Esta página no cargó · Chactivo</title>
    <style>
      :root {
        color-scheme: light;
        --canvas: #f6f8fc;
        --surface: #ffffff;
        --chrome: #080d1c;
        --fg: #101828;
        --muted: #52607a;
        --line: #dfe5ef;
        --brand: #1762f0;
        --brand-strong: #0f4dcc;
        --brand-soft: #e7efff;
        --danger: #c43d4f;
        --danger-soft: #fff0f2;
      }
      * { box-sizing: border-box; }
      html, body { min-height: 100%; }
      body {
        margin: 0;
        min-height: 100vh;
        background: var(--canvas);
        color: var(--fg);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .shell { min-height: 100vh; display: flex; flex-direction: column; }
      .header {
        min-height: 4rem;
        display: flex;
        align-items: center;
        border-bottom: 1px solid rgba(223, 229, 239, .92);
        background: rgba(255, 255, 255, .94);
        backdrop-filter: blur(12px);
      }
      .header-inner {
        width: 100%;
        max-width: 64rem;
        margin: 0 auto;
        padding: 0 1rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .brand { display: inline-flex; align-items: center; gap: .625rem; color: var(--fg); text-decoration: none; }
      .brand img { width: 1.75rem; height: 2rem; object-fit: contain; }
      .brand-name { display: block; font-size: 1.125rem; line-height: 1; font-weight: 800; letter-spacing: -.025em; }
      .brand-tagline { display: block; margin-top: .25rem; color: var(--muted); font-size: .6875rem; font-weight: 500; line-height: 1; }
      .header-link {
        display: inline-flex;
        min-height: 2.5rem;
        align-items: center;
        border-radius: .75rem;
        padding: 0 .75rem;
        color: var(--muted);
        font-size: .875rem;
        font-weight: 600;
        text-decoration: none;
      }
      .header-link:hover { color: var(--fg); background: #f0f3f8; }
      main {
        width: 100%;
        max-width: 64rem;
        margin: 0 auto;
        flex: 1;
        display: grid;
        place-items: center;
        padding: 3rem 1rem;
      }
      .frame {
        position: relative;
        width: 100%;
        max-width: 40rem;
        overflow: hidden;
        border: 1px solid var(--line);
        border-radius: 1.5rem;
        background: var(--surface);
        box-shadow: 0 18px 42px rgba(16, 24, 40, .10), 0 2px 8px rgba(16, 24, 40, .05);
        padding: 2.5rem 1.5rem;
        text-align: center;
      }
      .frame::before {
        content: "";
        position: absolute;
        width: 16rem;
        height: 16rem;
        top: -9rem;
        right: -6rem;
        border-radius: 999px;
        background: var(--brand-soft);
        opacity: .7;
        pointer-events: none;
      }
      .content { position: relative; z-index: 1; }
      .state-icon {
        width: 4rem;
        height: 4rem;
        margin: 0 auto;
        display: grid;
        place-items: center;
        border-radius: 1.25rem;
        background: var(--danger-soft);
        color: var(--danger);
      }
      .state-icon svg { width: 1.75rem; height: 1.75rem; }
      h1 {
        margin: 1.5rem auto 0;
        max-width: 30rem;
        font-size: clamp(1.75rem, 4vw, 2.25rem);
        line-height: 1.08;
        letter-spacing: -.035em;
        font-weight: 800;
      }
      .message { max-width: 30rem; margin: .75rem auto 0; color: var(--muted); font-size: 1rem; line-height: 1.65; }
      .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: .5rem; margin-top: 2rem; }
      .action {
        min-height: 2.75rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: .75rem;
        padding: 0 1.25rem;
        font: inherit;
        font-size: .875rem;
        font-weight: 700;
        line-height: 1;
        text-decoration: none;
        cursor: pointer;
        transition: background-color .15s ease, border-color .15s ease, color .15s ease, transform .15s ease;
      }
      .action:active { transform: scale(.98); }
      .action:focus-visible, .header-link:focus-visible, .brand:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
      .primary { border: 1px solid var(--brand); background: var(--brand); color: #fff; }
      .primary:hover { border-color: var(--brand-strong); background: var(--brand-strong); }
      .secondary { border: 1px solid var(--line); background: var(--surface); color: var(--fg); }
      .secondary:hover { border-color: #c5cedd; background: #f0f3f8; }
      .note { margin: 1.5rem auto 0; color: var(--muted); font-size: .8125rem; line-height: 1.55; }
      @media (min-width: 640px) {
        .header-inner { padding: 0 1.5rem; }
        main { padding: 4rem 1.5rem; }
        .frame { padding: 3rem 2.5rem; }
      }
      @media (max-width: 420px) {
        .header-link { padding: 0 .5rem; font-size: .8125rem; }
        .brand-tagline { display: none; }
        main { padding: 2rem .75rem; }
        .frame { border-radius: 1.25rem; padding: 2rem 1rem; }
        .actions { flex-direction: column; }
        .action { width: 100%; }
      }
    </style>
  </head>
  <body>
    <div class="shell">
      <header class="header">
        <div class="header-inner">
          <a class="brand" href="/" aria-label="Chactivo, inicio">
            <img src="/favicon-chactivo.svg" width="28" height="32" alt="" aria-hidden="true" />
            <span>
              <span class="brand-name">Chactivo</span>
              <span class="brand-tagline">Conecta a tu manera</span>
            </span>
          </a>
          <a class="header-link" href="/">Ir al inicio</a>
        </div>
      </header>
      <main>
        <section class="frame" aria-labelledby="error-title">
          <div class="content">
            <div class="state-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.3 3.6 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <h1 id="error-title">Esta página no cargó</h1>
            <p class="message">Algo salió mal. Puedes reintentar o volver al inicio.</p>
            <div class="actions">
              <button class="action primary" type="button" onclick="location.reload()">Reintentar</button>
              <a class="action secondary" href="/">Ir al inicio</a>
            </div>
            <p class="note">Si el problema continúa, inténtalo de nuevo en unos instantes.</p>
          </div>
        </section>
      </main>
    </div>
  </body>
</html>`;
}
