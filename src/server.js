const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/prisma');

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log('====================================================');
  console.log(`🚀 ActionVerse API Server berjalan pada port ${env.port}`);
  console.log(`🌍 Environment   : ${env.nodeEnv}`);
  console.log(`🔗 Base URL      : http://localhost:${env.port}/api/v1`);
  console.log(
    `🖼️  Media Storage : ${
      env.isCloudinaryConfigured ? 'Cloudinary Cloud' : 'Local Static Fallback (/uploads)'
    }`
  );
  console.log('====================================================');
});

const gracefulShutdown = async (signal) => {
  console.log(`\n⚠️ Menerima sinyal ${signal}. Menutup server ActionVerse secara aman...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log('✅ Koneksi HTTP & Prisma berhasil ditutup.');
    process.exit(0);
  });
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
