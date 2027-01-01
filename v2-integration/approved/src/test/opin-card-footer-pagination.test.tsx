import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { renderSettled } from './render-settled';
import {
  OPIN_VISUAL_PAGE_SIZE,
  OpinProfileBlurredCard,
  OpinVisualMediaExploration,
  createOpinVisualQaPosts,
} from '@/components/v2/OpinVisualExploration';

afterEach(async () => {
  await act(async () => {});
  cleanup();
});

describe('CHACTIVO_OPIN_CARD_FOOTER_AND_PAGINATION_R1 · Tarjeta 75/25, footer único y paginación de 20', () => {
  it('mantiene layout 75/25 sin altura fija, agrupa Reacciones/Respuestas/Enviar al Inbox en un único footer y deja Denunciar en menú secundario', async () => {
    const qa = createOpinVisualQaPosts(4);
    const shortPost = qa.posts[0]!;
    const longPost = qa.posts[1]!;

    const { container } = await renderSettled(
      <div>
        <OpinProfileBlurredCard post={shortPost} meta={qa.metaById[shortPost.id]} />
        <OpinProfileBlurredCard post={longPost} meta={qa.metaById[longPost.id]} />
      </div>,
    );

    const articles = container.querySelectorAll('article[data-opin-prototype="OPIN_PROFILE_BLURRED_CARD"]');
    expect(articles).toHaveLength(2);

    for (const article of articles) {
      // Sin altura fija que rompa contenido
      expect(article.className).not.toContain('h-full');
      expect(article.querySelector('[data-opin-text-pane="75"]')).not.toBeNull();
      expect(article.querySelector('[data-opin-media-pane="profile-blurred"]')).not.toBeNull();

      // Único footer inferior con las 3 acciones y Enviar al Inbox como acción primaria
      const footers = article.querySelectorAll('footer[data-opin-card-footer]');
      expect(footers).toHaveLength(1);
      const footer = footers[0] as HTMLElement;
      expect(within(footer).getByRole('button', { name: /Reacciones/i })).toBeInTheDocument();
      expect(within(footer).getByRole('button', { name: /Respuestas/i })).toBeInTheDocument();
      const inboxBtn = within(footer).getByRole('button', { name: 'Enviar al Inbox' });
      expect(inboxBtn).toHaveAttribute('data-opin-primary-action', 'inbox');
      expect(inboxBtn.className).toContain('bg-brand');

      // Denunciar NO está en el footer, vive dentro del menú secundario
      expect(within(footer).queryByRole('button', { name: /Denunciar/i })).toBeNull();
    }

    // Texto corto no muestra "Ver más"; texto largo sí lo muestra y expande verticalmente
    const longArticle = articles[1] as HTMLElement;
    const verMasBtn = within(longArticle).getByRole('button', { name: 'Ver más' });
    fireEvent.click(verMasBtn);
    expect(within(longArticle).getByRole('button', { name: 'Ver menos' })).toBeInTheDocument();

    // Abrir menú secundario muestra Denunciar
    const menuTrigger = within(longArticle).getByRole('button', { name: /Más opciones para publicación/i });
    fireEvent.click(menuTrigger);
    expect(within(longArticle).getByRole('menuitem', { name: 'Denunciar' })).toBeInTheDocument();
  });

  it('pagina visualmente 20 OPIN por página con controles Anterior, números de página y Siguiente', async () => {
    const qa = createOpinVisualQaPosts(45);
    const { container } = await renderSettled(
      <OpinVisualMediaExploration
        posts={qa.posts}
        postMetaById={qa.metaById}
        pageSize={OPIN_VISUAL_PAGE_SIZE}
        qaVisualMode
      />,
    );

    const grid = container.querySelector('[data-opin-exploration-grid]')!;
    expect(grid.querySelectorAll('article')).toHaveLength(20);

    const nav = screen.getByRole('navigation', { name: 'Paginación de OPIN' });
    const prevBtn = within(nav).getByRole('button', { name: 'Anterior' });
    const nextBtn = within(nav).getByRole('button', { name: 'Siguiente' });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();
    expect(within(nav).getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('button', { name: '2' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: '3' })).toBeInTheDocument();

    // Ir a página 2 (20 OPIN)
    fireEvent.click(nextBtn);
    expect(grid.querySelectorAll('article')).toHaveLength(20);
    expect(within(nav).getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
    expect(prevBtn).not.toBeDisabled();

    // Ir a página 3 (5 OPIN restantes)
    fireEvent.click(within(nav).getByRole('button', { name: '3' }));
    expect(grid.querySelectorAll('article')).toHaveLength(5);
    expect(within(nav).getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');
    expect(nextBtn).toBeDisabled();
  });
});
