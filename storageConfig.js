/**
 * Modular Storage & Real-Time Sync Adapter (Cloudflare Pages & Workers Compatible)
 * --------------------------------------------------------------------------------
 * Reads and writes the single JSON state payload:
 *   {
 *     envelopeTitle,
 *     envelopeSubtitle,
 *     letterDate,
 *     letterGreeting,
 *     letterText,
 *     mediaUrl,
 *     imageUrls,
 *     lastUpdated,
 *     isEditing
 *   }
 *
 * Uses standard browser `fetch()` (GET to read, PUT/POST to save) with zero
 * Node.js-only dependencies. Works out of the box with:
 *   1. Cloudflare Pages Functions (`/api/letter` + Workers KV binding `LETTER_KV`)
 *   2. Any external Cloudflare Worker or Cloud Server URL
 *   3. Automatic `localStorage` + `BroadcastChannel` fallback during local preview
 */

const SYNC_CHANNEL_NAME = 'digital-letter-live-sync-v2';

/**
 * Ensures any loaded or saved state strictly matches the expected JSON schema.
 * @param {any} raw
 * @param {any} fallbackState
 */
export function normalizeLetterState(raw, fallbackState) {
  const base = fallbackState || {
    envelopeTitle: 'For Your Eyes Only',
    envelopeSubtitle: 'A quiet note waiting for you — tap to open.',
    letterDate: 'December 2, 2026',
    letterGreeting: 'Hey,',
    letterText: '',
    mediaUrl: '',
    imageUrls: [],
    lastUpdated: new Date().toISOString(),
    isEditing: false,
  };

  if (!raw || typeof raw !== 'object') {
    return { ...base };
  }

  const imageUrls = Array.isArray(raw.imageUrls)
    ? raw.imageUrls
        .filter((item) => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
    : Array.isArray(base.imageUrls)
      ? [...base.imageUrls]
      : [];

  return {
    envelopeTitle:
      typeof raw.envelopeTitle === 'string' && raw.envelopeTitle.trim()
        ? raw.envelopeTitle
        : base.envelopeTitle,
    envelopeSubtitle:
      typeof raw.envelopeSubtitle === 'string'
        ? raw.envelopeSubtitle
        : base.envelopeSubtitle,
    letterDate:
      typeof raw.letterDate === 'string'
        ? raw.letterDate
        : base.letterDate,
    letterGreeting:
      typeof raw.letterGreeting === 'string'
        ? raw.letterGreeting
        : base.letterGreeting,
    letterText:
      typeof raw.letterText === 'string' ? raw.letterText : base.letterText,
    mediaUrl:
      typeof raw.mediaUrl === 'string' ? raw.mediaUrl.trim() : base.mediaUrl,
    imageUrls,
    lastUpdated:
      typeof raw.lastUpdated === 'string' && raw.lastUpdated
        ? raw.lastUpdated
        : new Date().toISOString(),
    isEditing: Boolean(raw.isEditing),
  };
}

/**
 * Creates a storage adapter bound to your App CONFIG.
 * @param {import('./types').LetterConfig} config
 */
export function createStorageAdapter(config) {
  const endpoint = (config.cloudEndpointUrl || '').trim();
  const sseEndpoint = (config.sseEndpointUrl || '').trim();
  const hasCloudEndpoint = Boolean(endpoint);
  const saveMethod = config.saveMethod === 'POST' ? 'POST' : 'PUT';
  const pollIntervalMs = Math.max(1500, Number(config.pollIntervalMs) || 2000);
  const storageKey = config.localStorageKey || 'digital_letter_state_v2';

  function readLocalFallback() {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        return normalizeLetterState(JSON.parse(saved), config.defaultState);
      }
    } catch {
      // Ignore storage parsing errors
    }
    return normalizeLetterState(config.defaultState, config.defaultState);
  }

  function writeLocalFallback(state) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.postMessage({ type: 'STATE_UPDATE', payload: state });
        channel.close();
      }
    } catch {
      // Ignore localStorage quota or private-mode errors
    }
  }

  /**
   * Fetch the latest letter JSON payload from your Cloudflare Worker / Cloud Server,
   * or fall back cleanly to localStorage if no JSON backend is active yet.
   */
  async function readState() {
    if (!hasCloudEndpoint) {
      return {
        ok: true,
        source: /** @type {const} */ ('local'),
        state: readLocalFallback(),
      };
    }

    try {
      const cacheBustUrl = endpoint.includes('?')
        ? `${endpoint}&_t=${Date.now()}`
        : `${endpoint}?_t=${Date.now()}`;

      const response = await fetch(cacheBustUrl, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        throw new Error(`Endpoint did not return JSON (${response.status})`);
      }

      const data = await response.json();

      // If KV hasn't been initialized yet (`initialized: false`), keep local/default state
      if (data && data.initialized === false) {
        return {
          ok: true,
          source: /** @type {const} */ ('cloud'),
          kvConfigured: Boolean(data.kvConfigured),
          state: readLocalFallback(),
        };
      }

      const normalized = normalizeLetterState(data, config.defaultState);
      writeLocalFallback(normalized);

      return {
        ok: true,
        source: /** @type {const} */ ('cloud'),
        kvConfigured: true,
        state: normalized,
      };
    } catch (error) {
      return {
        ok: false,
        source: /** @type {const} */ ('local'),
        state: readLocalFallback(),
        error: error instanceof Error ? error.message : 'Unable to reach cloud server',
      };
    }
  }

  /**
   * Persist the updated letter JSON payload via PUT/POST to your Cloudflare Worker / Cloud Server
   * (sending X-Owner-Password for verification) and update local cache.
   * @param {Partial<import('./types').LetterState>} nextState
   * @param {string} ownerPassword
   */
  async function writeState(nextState, ownerPassword = '') {
    const current = readLocalFallback();
    const payload = normalizeLetterState(
      {
        ...current,
        ...nextState,
        lastUpdated: new Date().toISOString(),
      },
      config.defaultState
    );

    writeLocalFallback(payload);

    if (!hasCloudEndpoint) {
      return {
        ok: true,
        source: /** @type {const} */ ('local'),
        state: payload,
      };
    }

    try {
      const response = await fetch(endpoint, {
        method: saveMethod,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Owner-Password': ownerPassword,
          ...(ownerPassword ? { Authorization: `Bearer ${ownerPassword}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          unauthorized: true,
          source: /** @type {const} */ ('cloud'),
          state: payload,
          error: 'Invalid owner password on server',
        };
      }

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        throw new Error(`Cloud save unavailable (HTTP ${response.status})`);
      }

      const json = await response.json();
      const serverPayload =
        json && typeof json === 'object' && 'letterText' in json
          ? normalizeLetterState(json, payload)
          : payload;

      writeLocalFallback(serverPayload);

      return {
        ok: true,
        source: /** @type {const} */ ('cloud'),
        kvConfigured: json?.kvConfigured !== false,
        state: serverPayload,
      };
    } catch (error) {
      return {
        ok: false,
        source: /** @type {const} */ ('local'),
        state: payload,
        error: error instanceof Error ? error.message : 'Saved locally only',
      };
    }
  }

  /**
   * Verifies the entered password against CONFIG.ownerPassword.
   * @param {string} inputPassword
   */
  function verifyOwnerPassword(inputPassword) {
    return inputPassword === config.ownerPassword;
  }

  /**
   * Subscribes to real-time updates (Google Docs style):
   * - Uses Server-Sent Events (SSE) if `sseEndpointUrl` is configured
   * - Runs fast HTTP polling every `pollIntervalMs` when `cloudEndpointUrl` is configured
   * - Listens to BroadcastChannel & storage events for instant local tab sync
   * @param {{
   *   onUpdate: (state: import('./types').LetterState, source: 'cloud' | 'local') => void,
   *   onConnectionChange?: (connected: boolean, source: 'cloud' | 'local') => void
   * }} handlers
   */
  function subscribeToUpdates({ onUpdate, onConnectionChange }) {
    let isDisposed = false;
    let pollTimer = null;
    let eventSource = null;
    let broadcast = null;

    async function pollOnce() {
      if (isDisposed) return;
      const result = await readState();
      if (isDisposed) return;

      if (result.ok) {
        onUpdate(result.state, result.source);
        onConnectionChange?.(true, result.source);
      } else {
        onConnectionChange?.(false, result.source);
      }
    }

    if (hasCloudEndpoint && sseEndpoint && typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource(sseEndpoint);
        eventSource.onmessage = (event) => {
          if (isDisposed) return;
          try {
            const parsed = JSON.parse(event.data);
            const normalized = normalizeLetterState(parsed, config.defaultState);
            writeLocalFallback(normalized);
            onUpdate(normalized, 'cloud');
            onConnectionChange?.(true, 'cloud');
          } catch {
            // Ignore malformed SSE heartbeats
          }
        };
        eventSource.onerror = () => {
          if (!isDisposed) {
            onConnectionChange?.(false, 'cloud');
          }
        };
      } catch {
        // Fallback to polling below
      }
    }

    if (hasCloudEndpoint) {
      pollTimer = window.setInterval(pollOnce, pollIntervalMs);
    }

    if (typeof BroadcastChannel !== 'undefined') {
      broadcast = new BroadcastChannel(SYNC_CHANNEL_NAME);
      broadcast.onmessage = (event) => {
        if (isDisposed) return;
        if (event.data?.type === 'STATE_UPDATE' && event.data.payload) {
          onUpdate(
            normalizeLetterState(event.data.payload, config.defaultState),
            hasCloudEndpoint ? 'cloud' : 'local'
          );
        }
      };
    }

    const handleStorageEvent = (event) => {
      if (isDisposed) return;
      if (event.key === storageKey && event.newValue) {
        try {
          onUpdate(
            normalizeLetterState(JSON.parse(event.newValue), config.defaultState),
            hasCloudEndpoint ? 'cloud' : 'local'
          );
        } catch {
          // Ignore malformed storage payload
        }
      }
    };

    window.addEventListener('storage', handleStorageEvent);

    return () => {
      isDisposed = true;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
      if (eventSource) {
        eventSource.close();
      }
      if (broadcast) {
        broadcast.close();
      }
      window.removeEventListener('storage', handleStorageEvent);
    };
  }

  return {
    hasCloudEndpoint,
    readState,
    writeState,
    verifyOwnerPassword,
    subscribeToUpdates,
  };
}
