import React, { useState } from 'react';
import { Check, ChevronDown, Plus, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  OPIN_CATEGORY_FILTERS,
  OPIN_VIEW_FILTERS,
  useOpinFiltersOptional,
} from '@/contexts/OpinFiltersContext';

/**
 * Controles de OPIN dentro del navbar principal.
 *
 * No crean estado propio: leen y escriben el contexto unico de OPIN
 * (OpinFiltersProvider) que el feed alimenta. Si el provider no esta
 * montado (chat, baul, /opin/new, etc.) devuelven null, de modo que los
 * controles solo existen dentro de /opin.
 */

const useOpinNavbarState = () => {
  const filters = useOpinFiltersOptional();

  if (!filters) return null;

  const {
    activeFilter,
    setActiveFilter,
    selectedTypeFilter,
    setSelectedTypeFilter,
    viewCounts,
    noteCount,
    canUseMineFilter,
  } = filters;

  // "Mis intenciones" solo existe para usuarios con sesion, igual que hoy.
  const viewOptions = OPIN_VIEW_FILTERS.filter((view) => view.id !== 'mine' || canUseMineFilter);
  const activeView = viewOptions.find((view) => view.id === activeFilter) || viewOptions[0];
  const activeCategory =
    OPIN_CATEGORY_FILTERS.find((category) => category.id === selectedTypeFilter) ||
    OPIN_CATEGORY_FILTERS[0];

  return {
    activeFilter,
    setActiveFilter,
    selectedTypeFilter,
    setSelectedTypeFilter,
    viewCounts,
    noteCount,
    viewOptions,
    activeView,
    activeCategory,
  };
};

const FilterOptionList = ({ options, activeId, counts, onSelect }) => (
  <div className="flex flex-col gap-1">
    {options.map((option) => {
      const isActive = activeId === option.id;
      const count = counts && typeof counts[option.id] === 'number' ? counts[option.id] : null;
      return (
        <button
          key={option.id}
          type="button"
          onClick={() => onSelect(option.id)}
          aria-pressed={isActive}
          className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors ${
            isActive
              ? 'border-cyan-200/60 bg-cyan-200/15 text-foreground'
              : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07]'
          }`}
        >
          <span>{option.label}</span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {count !== null ? count : null}
            {isActive ? <Check className="w-4 h-4" /> : null}
          </span>
        </button>
      );
    })}
  </div>
);

const OpinNavbarControls = () => {
  const state = useOpinNavbarState();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!state) return null;

  const {
    activeFilter,
    setActiveFilter,
    selectedTypeFilter,
    setSelectedTypeFilter,
    viewCounts,
    noteCount,
    viewOptions,
    activeView,
    activeCategory,
  } = state;

  return (
    <>
      <div className="hidden md:flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="cv-nav-link" aria-label="Cambiar vista de OPIN">
              <span className="text-sm font-medium">Vista: {activeView.label}</span>
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuLabel>Vista</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {viewOptions.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onSelect={() => setActiveFilter(option.id)}
                className="flex items-center justify-between gap-3"
              >
                <span>{option.label}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {typeof viewCounts[option.id] === 'number' ? viewCounts[option.id] : null}
                  {activeFilter === option.id ? <Check className="w-4 h-4" /> : null}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="cv-nav-link" aria-label="Cambiar categoría de OPIN">
              <span className="text-sm font-medium">Categorías: {activeCategory.label}</span>
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuLabel>Categorías</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {OPIN_CATEGORY_FILTERS.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onSelect={() => setSelectedTypeFilter(option.id)}
                className="flex items-center justify-between gap-3"
              >
                <span>{option.label}</span>
                {selectedTypeFilter === option.id ? <Check className="w-4 h-4" /> : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="md:hidden">
        <Button
          variant="ghost"
          size="icon"
          className="cv-icon-button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir filtros de OPIN"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </Button>

        <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Filtros de OPIN</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {noteCount > 0 ? `${noteCount} notas en esta vista. ` : ''}Elige la vista y la categoría del tablón.
            </p>
            <div className="flex flex-col gap-4 overflow-y-auto">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Vista
                </p>
                <FilterOptionList
                  options={viewOptions}
                  activeId={activeFilter}
                  counts={viewCounts}
                  onSelect={(id) => {
                    setActiveFilter(id);
                    setMobileOpen(false);
                  }}
                />
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Categorías
                </p>
                <FilterOptionList
                  options={OPIN_CATEGORY_FILTERS}
                  activeId={selectedTypeFilter}
                  onSelect={(id) => {
                    setSelectedTypeFilter(id);
                    setMobileOpen(false);
                  }}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export const OpinIntentButton = () => {
  const filters = useOpinFiltersOptional();

  if (!filters || !filters.canOpenIntent) return null;

  return (
    <Button onClick={filters.openIntent} className="cv-button-primary hidden sm:inline-flex">
      <Plus className="w-4 h-4" />
      <span>{filters.intentCtaLabel}</span>
    </Button>
  );
};

export default OpinNavbarControls;
