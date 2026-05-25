module.exports = {
  apps: [
    {
      name: 'amanda-dashboard',
      script: 'node_modules/next/dist/bin/next',
      args: 'dev --port 3001',
      interpreter: 'node',
      cwd: 'C:\\Users\\Administrator\\amanda-ai-dashboard',
      env: {
        NODE_ENV: 'development',
        PORT: 3001,
      },
    },
  ],
};
