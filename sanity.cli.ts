import { defineCliConfig } from 'sanity/cli';

// The sanity CLI doesn't read the site's .env on its own, so load it here.
try {
  process.loadEnvFile('.env');
} catch {
  // no .env file: fall back to variables already in the environment
}

export default defineCliConfig({
  api: {
    projectId: process.env.PUBLIC_SANITY_PROJECT_ID,
    dataset: process.env.PUBLIC_SANITY_DATASET || 'production',
  },
});
