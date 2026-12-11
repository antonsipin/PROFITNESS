import 'reflect-metadata'
import 'dotenv/config'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { NestFactory } from '@nestjs/core'
import { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module'
import { DEFAULT_API_PORT } from './constants'
import { BACKEND_ERRORS } from './errors'

async function bootstrap() {
  const certPath = process.env.TLS_CERT_PATH
  const keyPath = process.env.TLS_KEY_PATH
  if (Boolean(certPath) !== Boolean(keyPath)) throw new Error(BACKEND_ERRORS.tlsConfig)
  const app = await NestFactory.create<NestExpressApplication>(AppModule, certPath && keyPath ? {
    httpsOptions: { cert: readFileSync(certPath), key: readFileSync(keyPath) },
  } : {})
  app.setGlobalPrefix('api')
  app.enableCors({ origin: process.env.CLIENT_ORIGIN?.split(',') ?? true, credentials: true })
  const uploadDirectory = join(process.cwd(), 'uploads')
  mkdirSync(uploadDirectory, { recursive: true })
  app.useStaticAssets(uploadDirectory, { prefix: '/uploads/' })
  await app.listen(Number(process.env.PORT ?? DEFAULT_API_PORT), '0.0.0.0')
}

void bootstrap()
