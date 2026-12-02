require('dotenv').config();

const createApp = require('./app');

const PORT = Number(process.env.PORT) || 3100;

function validateEnvironment() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('Falta la variable de entorno obligatoria: GROQ_API_KEY');
  }
}

function startServer() {
  try {
    validateEnvironment();
    const app = createApp();
    return app.listen(PORT, () => {
      console.log(`ReVendia Agent Backend escuchando en http://localhost:${PORT}`);
      console.log(`Modelo Groq: ${process.env.GROQ_MODEL || 'openai/gpt-oss-20b'}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el backend de agentes:', error.message);
    process.exitCode = 1;
    return null;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer, validateEnvironment };
