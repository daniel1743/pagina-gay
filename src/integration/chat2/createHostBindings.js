import { createChat2Ports, createResourceController } from '../../adapters/chat2/index.js';
import { METHOD_CONTRACTS } from '../../contracts/chat2/catalog.js';
import { demand, fail, hasMethod } from '../../contracts/chat2/result.js';
import { createAuthBridge } from '../../bridges/chat2/authBridge.js';
import { createThemeBridge } from '../../bridges/chat2/themeBridge.js';
import { createPwaBridge } from '../../bridges/chat2/pwaBridge.js';
import { loadChat2RealServices, REAL_SERVICE_METHODS } from './realServices.js';

const READS = new Set(['auth.getSnapshot', 'policy.getSnapshot', 'profile.getOwn', 'people.listBaulCards',
  'people.getFavorites', 'safety.listOwnReports', 'security.getActivityVerification', 'navigation.getTheme', 'install.getSnapshot']);

/**
 * Engineering-only composition entry. Supply live getters from the existing contexts.
 * loadServices is a module-loader seam for tests/embedding, never a presentation prop.
 * The factory is intentionally NOT mounted into App, routing or providers.
 */
export async function createChat2HostBindings({ readAuth, readTheme, readPwa, loadServices = loadChat2RealServices } = {}) {
  let loaded;
  try { loaded = await loadServices(); } catch { loaded = null; }
  const modules = loaded?.modules ?? {};
  const runtimeAvailable = () => { try { return loaded?.isAvailable?.() === true; } catch { return false; } };
  let closed = false;
  const resources = new Set();
  const auth = createAuthBridge({ readAuth, onInvalidate: () => { for (const resource of resources) resource.clear(); } });
  const services = {};
  for (const [key, names] of Object.entries(REAL_SERVICE_METHODS)) {
    services[key] = {};
    for (const name of names) if (hasMethod(modules[key], name)) services[key][name] = (...args) => {
      demand(runtimeAvailable(), 'MISSING_DEPENDENCY');
      return modules[key][name](...args);
    };
  }
  services.auth = Object.fromEntries(['login', 'register', 'logout', 'updateProfile'].map((name) => [name, (...args) => {
    demand(runtimeAvailable(), 'MISSING_DEPENDENCY');
    return auth.invoke(name, args);
  }]));
  const theme = createThemeBridge(readTheme), install = createPwaBridge(readPwa);
  if (theme) services.theme = theme;
  if (install) services.install = install;
  const underlying = createChat2Ports({ getSession: auth.getSnapshot, services });
  const available = (contract) => {
    if (closed || contract.blocked) return false;
    if (contract.dependency === 'auth') return runtimeAvailable() && auth.hasAction(contract.method)
      && (contract.name !== 'setAvatar' || hasMethod(services.media, 'uploadProfilePhotoToSupabase'));
    if (REAL_SERVICE_METHODS[contract.dependency]) return runtimeAvailable() && hasMethod(services[contract.dependency], contract.method);
    if (contract.port === 'auth' || contract.port === 'policy') {
      try { auth.getSnapshot(); return true; } catch { return false; }
    }
    if (contract.dependency === 'theme') { try { theme?.getSnapshot(); return Boolean(theme); } catch { return false; } }
    if (contract.dependency === 'install') { try { install?.isInstalled(); return Boolean(install); } catch { return false; } }
    return true;
  };
  const ports = {};
  for (const contract of METHOD_CONTRACTS) {
    const { port, name } = contract;
    ports[port] ??= {};
    ports[port][name] = async (input) => {
      if (closed) return fail('DISPOSED');
      // A blocked callback does not even access a module or an auth getter.
      if (contract.blocked) return underlying[port][name](input);
      // Keep dependency availability and invocation in agreement without changing 1.0.0 shapes.
      if (contract.dependency && !available(contract)) return fail('MISSING_DEPENDENCY');
      return underlying[port][name](input);
    };
  }
  for (const [port, object] of Object.entries(ports)) {
    object.getCapabilities = () => {
      const flags = { ...underlying[port].getCapabilities() };
      for (const contract of METHOD_CONTRACTS.filter((row) => row.port === port)) flags[contract.capability] &&= available(contract);
      return Object.freeze(flags);
    };
    Object.freeze(object);
  }
  const dispose = () => {
    if (closed) return;
    closed = true; underlying.dispose(); auth.dispose();
    for (const resource of resources) resource.dispose();
    resources.clear();
  };
  const presentation = Object.freeze({ ...ports, dispose });
  return Object.freeze({
    ports: presentation,
    // Call from the existing host on EVERY auth-context transition, including signed-out states.
    sync({ sessionChanged = false } = {}) {
      if (closed) return fail('DISPOSED');
      try {
        auth.synchronize();
        // Feed an already-owned canonical auth event when a same-ID transition was batched.
        if (sessionChanged === true) auth.invalidate();
        return { ok: true, data: { synchronized: true } };
      } catch { return fail('AUTH_PENDING'); }
    },
    createReadResource(callback, options = {}) {
      demand(!closed, 'DISPOSED'); demand(READS.has(callback), 'INVALID_INPUT');
      const [port, name] = callback.split('.');
      const controller = createResourceController((input) => presentation[port][name](input), {
        getScope: auth.getScope, ...(typeof options.isEmpty === 'function' ? { isEmpty: options.isEmpty } : {}),
      });
      const resource = Object.freeze({
        getSnapshot: controller.getSnapshot, subscribe: controller.subscribe, load: controller.load, clear: controller.clear,
        dispose() { controller.dispose(); resources.delete(resource); },
      });
      resources.add(resource); return resource;
    },
    dispose,
  });
}
