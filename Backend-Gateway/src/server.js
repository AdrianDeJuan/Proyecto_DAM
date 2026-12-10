require('dotenv').config();

const createApp = require('./app');
const { getGatewayConfig } = require('./config/env');

function startServer() {
  try {
    const config = getGatewayConfig();
    const app = createApp(config);

    return app.listen(config.port, () => {
      console.log(`ReVendia API Gateway escuchando en http://localhost:${config.port}`);
      console.log(`Backend principal: ${config.mainApiUrl}`);
      console.log(`Backend de agentes: ${config.agentApiUrl}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el API Gateway:', error.message);
    process.exitCode = 1;
    return null;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
