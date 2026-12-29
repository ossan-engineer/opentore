import { appendFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const { GITHUB_EVENT_NAME, GITHUB_STEP_SUMMARY, HEAD_SHA, SOURCE_REF, VERCEL_TOKEN } = process.env;
const project = 'prj_W7wG87W2WuSG9Sg07NN8bZx2iEJq';
const production = GITHUB_EVENT_NAME === 'push';
const gitSource = { type: 'github', repoId: 1512682184, ref: SOURCE_REF, sha: HEAD_SHA };

const request = async (path, body) => {
  const response = await fetch(
    `https://api.vercel.com/${path}?teamId=team_8wbwevcrF1sC9AKyBPuGBzxp`,
    {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      headers: { Authorization: `Bearer ${VERCEL_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  if (!response.ok) throw Error(`Vercel API HTTP ${response.status}`);
  return response.json();
};

const { id } = await request('v13/deployments', {
  name: 'opentore',
  project,
  gitSource,
  ...(production ? { target: 'production' } : {}),
});
if (!id) throw Error('配信 ID がありません');
for (;;) {
  const deployment = await request(`v13/deployments/${id}`);
  if (deployment.readyState === 'READY') {
    if (
      deployment.projectId !== project ||
      deployment.gitSource?.sha !== HEAD_SHA ||
      (deployment.target === 'production') !== production
    )
      throw Error('配信先またはコミットが一致しません');
    appendFileSync(GITHUB_STEP_SUMMARY, `https://${deployment.url} (${HEAD_SHA})\n`);
    break;
  }
  if (['ERROR', 'CANCELED'].includes(deployment.readyState)) throw Error('配信に失敗しました');
  await wait(5000);
}
