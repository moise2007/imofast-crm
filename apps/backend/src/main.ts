import { NestFactory } from '@nestjs/core';
import { configureApp } from './configure-app.js';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  configureApp(app);

  const config = new DocumentBuilder()
    .setTitle('ImoFast CRM API')
    .setDescription('API documentation for ImoFast CRM')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Authentification', "Gestion de l'authentification")
    .addTag('Utilisateurs', 'Gestion des utilisateurs')
    .addTag('Prospects', 'Gestion des prospects')
    .addTag('Biens immobiliers', 'Gestion des biens immobiliers')
    .addTag('Appels', 'Gestion des appels')
    .addTag('Rendez-vous', 'Gestion des rendez-vous')
    .addTag('Calendrier', 'Gestion du calendrier')
    .addTag('Objectifs', 'Gestion des objectifs')
    .addTag('Commissions', 'Gestion des commissions')
    .addTag('Tableau de bord', "Vue d'ensemble")
    .addTag('Statistiques', 'Statistiques détaillées')
    .addTag('Paramètres', "Configuration de l'application")
    .addTag('Sauvegardes', 'Gestion des sauvegardes')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 4310;
  await app.listen(port);
  console.log(`🚀 ImoFast CRM API running on http://localhost:${port}/api`);
  console.log(`📚 Swagger docs available at http://localhost:${port}/api/docs`);
}
await bootstrap();
