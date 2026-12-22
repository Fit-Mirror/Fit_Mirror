const productionApi = 'https://fit-mirror-backend-k6fc.onrender.com';
const segment = value => encodeURIComponent(value);

export function createFitnessApi(supabase, apiUrl = productionApi) {
  const base = apiUrl.replace(/\/+$/, '');

  async function request(path, method = 'GET', body) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) throw new Error('Sign in to sync your Fit Mirror data.');
    const response = await fetch(base + path, {
      method,
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 204) return;
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(result?.error?.message || 'Fit Mirror could not sync your data.');
    return result;
  }

  return {
    workouts: (limit = 50, offset = 0) => request(`/workouts?limit=${limit}&offset=${offset}`).then(result => result.workouts),
    workout: id => request(`/workouts/${segment(id)}`).then(result => result.workout),
    async saved() {
      const items = [];
      let offset = 0;
      do {
        const result = await request(`/me/saved-workouts?offset=${offset}`);
        items.push(...result.saves);
        offset = result.nextOffset;
      } while (offset !== null);
      return items;
    },
    setSaved: (id, saved) => request(`/me/saved-workouts/${segment(id)}`, saved ? 'PUT' : 'DELETE'),
    plan: () => request('/me/plan').then(result => result.entries),
    setPlanned: (day, id, planned) => request(`/me/plan/${segment(day)}/${segment(id)}`, planned ? 'PUT' : 'DELETE'),
    training: () => request('/me/training-sessions'),
    recordSession: session => request(`/me/training-sessions/${segment(session.id)}`, 'PUT', {
      workoutId: session.workoutId, day: session.day, at: session.at, mode: session.mode,
      ...(session.sets ? { sets: session.sets } : {}),
    }),
  };
}

export const planWeekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export async function syncTraining(api, local) {
  const { sessions, attempts } = await api.training();
  const uploaded = new Set(sessions.map(session => session.id));
  const pending = local.filter(item => !uploaded.has(item.id) && !item.testOnly && ['camera', 'manual'].includes(item.mode));
  // Keep failed uploads in the owned local archive and retry on the next sync.
  let failed = false;
  for (let index = 0; index < pending.length; index += 8) {
    const results = await Promise.allSettled(pending.slice(index, index + 8).map(item => api.recordSession(item)));
    failed ||= results.some(result => result.status === 'rejected');
  }
  const merged = new Map([...sessions, ...pending, ...attempts]
    .filter(item => Number.isFinite(Date.parse(item.at)))
    .map(item => [item.id, item]));
  return { sessions: [...merged.values()], failed };
}
