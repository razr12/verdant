module.exports = {
  apps: [
    {
      name: 'oracle',
      cwd: 'backend',
      script: 'src/scripts',
      interpreter: 'node',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false,
      time: true,
      out_file: 'logs/oracle-out.log',
      error_file: 'logs/oracle-error.log',
      env: {
      }
    }
  ]
};


