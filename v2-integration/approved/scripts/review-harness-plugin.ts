import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { REVIEW_IMPORT_MAP } from "../src/review/importmap";

/** Serves src/review/index.html at /__review ONLY on the dev server; build ignores it. */
/** Dev-only aliases: some preview proxies reserve "__" paths. */
const REVIEW_PATHS = ["/__review", "/revision-visual"];

function isLoopbackHost(hostHeader: string | undefined): boolean {
  if (!hostHeader) return false;
  const host = hostHeader.split(',')[0]?.trim() ?? '';
  const hostname = host.startsWith('[') ? host.slice(1, host.indexOf(']')) : host.split(':')[0];
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

export function reviewHarnessPlugin(): Plugin {
  return {
    name: "chactivo-review-harness",
    apply: "serve",
    enforce: "pre",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "";
        const path = (url.split("?")[0] ?? "").replace(/\/+$/, "");
        if (!REVIEW_PATHS.includes(path)) return next();
        if (!isLoopbackHost(req.headers.host)) return next();
        try {
          const html = await readFile(resolve(server.config.root, "src/review/index.html"), "utf8");
          const out = await server.transformIndexHtml(url, html);
          const map = `<script type="importmap">${JSON.stringify(REVIEW_IMPORT_MAP)}</script>`;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.setHeader("X-Robots-Tag", "noindex");
          res.end(out.replace(/<head>/i, `<head>${map}`));
        } catch (e) { next(e); }
      });
    },
  };
}

/**
 * Puente dev-only entre las superficies de producto y el Visual Review Harness.
 *
 * `build` recibe únicamente stubs (`null` / `false`), así que ningún módulo de
 * `src/review/**` entra en el artefacto Production. `serve` recibe los
 * componentes reales cargados de forma diferida: el harness sigue disponible en
 * `/__review` sin que los archivos de producción importen `src/review/**`.
 */
const REVIEW_BRIDGE_ID = "virtual:chactivo-review";
const RESOLVED_REVIEW_BRIDGE_ID = "\0" + REVIEW_BRIDGE_ID;

const REVIEW_BRIDGE_DEV = `
import { createElement, lazy, Suspense } from 'react';

export const REVIEW_HARNESS_AVAILABLE = true;

export function devReviewActive() {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const loopback = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
  return loopback
    && ['/__review', '/revision-visual'].includes(window.location.pathname)
    && new URLSearchParams(window.location.search).get('audit') === 'full';
}

const lazyNamed = (load, name) => lazy(() => load().then((module) => ({ default: module[name] })));
const withSuspense = (Component) => function ReviewHarnessSurface(props) {
  return createElement(Suspense, { fallback: null }, createElement(Component, props));
};

export const LocalDemoEntry = withSuspense(lazyNamed(() => import('@/review/LocalDemoEntry'), 'LocalDemoEntry'));
export const ReviewRoomsPane = withSuspense(lazyNamed(() => import('@/review/ReviewRoomsPane'), 'ReviewRoomsPane'));
export const ReviewRoomThread = withSuspense(lazyNamed(() => import('@/review/ReviewRoomThread'), 'ReviewRoomThread'));
export const ReviewOpinFeed = withSuspense(lazyNamed(() => import('@/review/HiddenSurfacesReview'), 'ReviewOpinFeed'));
export const ReviewOpinDetail = withSuspense(lazyNamed(() => import('@/review/HiddenSurfacesReview'), 'ReviewOpinDetail'));
export const ReviewOpinCreate = withSuspense(lazyNamed(() => import('@/review/HiddenSurfacesReview'), 'ReviewOpinCreate'));
export const ReviewEssencesFeed = withSuspense(lazyNamed(() => import('@/review/HiddenSurfacesReview'), 'ReviewEssencesFeed'));
export const ReviewEssenceDetail = withSuspense(lazyNamed(() => import('@/review/HiddenSurfacesReview'), 'ReviewEssenceDetail'));
export const ReviewProfile = withSuspense(lazyNamed(() => import('@/review/ReviewProfile'), 'ReviewProfile'));
export const ReviewNowExtras = withSuspense(lazyNamed(() => import('@/review/HiddenSurfacesReview'), 'ReviewNowExtras'));

export async function loadReviewNow() {
  const { makeFixtures, readReviewState } = await import('@/review/fixtures');
  const fixture = makeFixtures(readReviewState(window.location.search));
  const ctx = { scopeRevision: 'review', signal: new AbortController().signal };
  const [people, rooms, requests, chats] = await Promise.all([
    fixture.ports.invoke('people.list', { cursor: null, limit: 20 }, ctx),
    fixture.ports.invoke('rooms.list', { cursor: null, limit: 20 }, ctx),
    fixture.ports.invoke('requests.list', { direction: 'incoming', cursor: null, limit: 20 }, ctx),
    fixture.ports.invoke('privateChat.list', { cursor: null, limit: 20 }, ctx),
  ]);
  if (!people.ok || !rooms.ok || !requests.ok || !chats.ok) return null;
  return { people: people.data.items, rooms: rooms.data.items, requests: requests.data.items, chats: chats.data.items, demo: fixture.demo };
}

export async function loadReviewRoom() {
  const { makeFixtures, readReviewState } = await import('@/review/fixtures');
  return makeFixtures(readReviewState(window.location.search)).demo.roomDemo;
}
`;

const REVIEW_BRIDGE_PROD = `
export const REVIEW_HARNESS_AVAILABLE = false;
export function devReviewActive() { return false; }
export const LocalDemoEntry = null;
export const ReviewRoomsPane = null;
export const ReviewRoomThread = null;
export const ReviewOpinFeed = null;
export const ReviewOpinDetail = null;
export const ReviewOpinCreate = null;
export const ReviewEssencesFeed = null;
export const ReviewEssenceDetail = null;
export const ReviewProfile = null;
export const ReviewNowExtras = null;
export async function loadReviewNow() { return null; }
export async function loadReviewRoom() { return null; }
`;

export function reviewHarnessBridgePlugin(options: { stub?: boolean } = {}): Plugin {
  let command: "build" | "serve" = "serve";
  return {
    name: "chactivo-review-harness-bridge",
    enforce: "pre",
    configResolved(config) {
      command = config.command;
    },
    resolveId(id) {
      return id === REVIEW_BRIDGE_ID ? RESOLVED_REVIEW_BRIDGE_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_REVIEW_BRIDGE_ID) return null;
      return options.stub || command === "build" ? REVIEW_BRIDGE_PROD : REVIEW_BRIDGE_DEV;
    },
  };
}
