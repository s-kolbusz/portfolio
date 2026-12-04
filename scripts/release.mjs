// The name every error report and every uploaded source map carries: `portfolio@<commit>`, the
// `package@version` form Rustrak shows apart. Read by next.config.ts (into the bundle as
// process.env.RELEASE) and by upload-sourcemaps.mjs, so the two can never disagree. Vercel gives the
// commit as VERCEL_GIT_COMMIT_SHA; a local build asks git.
import { execSync } from 'node:child_process'

export const PACKAGE = 'portfolio'

const commit = () => {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
}

export const COMMIT = commit()
export const RELEASE = `${PACKAGE}@${COMMIT}`
