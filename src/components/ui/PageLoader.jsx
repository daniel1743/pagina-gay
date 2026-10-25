/**
 * PageLoader - fallback de Suspense para code splitting.
 *
 * Usa el loader de marca canónico (Magic Patterns): símbolo respirando +
 * wordmark sobre canvas claro. Las guidelines de marca prohíben combinar el
 * símbolo con un spinner genérico.
 *
 * Se mantiene el mismo export default y el contenedor a pantalla completa
 * para no alterar el comportamiento de Suspense ni provocar CLS.
 */
import React from 'react';
import { BrandLoader } from '@/components/brand/BrandLoader';

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-canvas">
    <BrandLoader showWordmark />
  </div>
);

export default PageLoader;
